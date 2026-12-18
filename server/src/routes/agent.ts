import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { ApiError, asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';
import { decideMeal, type PantryLine } from '../services/AgentService';
import { bestVariant, productList } from '../services/sku';
import { forgetReadCache } from '../mcp/client';
import { mcpIntent, mcpStatus, type ToolCall } from '../mcp';

const router = Router();
router.use(requireAuth);

const decideSchema = z.object({
  dish: z.string().min(2).max(80),
  ingredients: z.array(z.string().min(1).max(120)).max(30).default([]),
  pantry: z.array(z.object({ name: z.string().min(1).max(80), quantity: z.string().max(40).optional() })).max(60).optional(),
  preferPantry: z.boolean().default(false),
  cookMinutes: z.coerce.number().int().min(1).max(180).default(20),
  minutesAvailable: z.coerce.number().int().min(1).max(300).default(30),
  budgetRupees: z.coerce.number().int().min(20).max(5000).default(200),
  autoCart: z.boolean().default(false),
});

/** Reads the caller's available stock as pantry lines. */
function pantryFor(userId: string): PantryLine[] {
  const rows = db
    .prepare("SELECT name, quantity FROM stock_items WHERE user_id = ? AND status = 'available'")
    .all(userId) as { name: string; quantity: string | null }[];
  return rows.map((r) => ({ name: r.name, quantity: r.quantity ?? undefined }));
}

/**
 * The product's central decision: cook tonight or order.
 * Returns the agent's verdict, the priced gap list, and optionally a pre-built Instamart cart.
 */
router.post(
  '/decide',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(decideSchema, req.body);

    const dbPantry = pantryFor(userId);
    const effectivePantry = body.preferPantry && body.pantry ? body.pantry : (dbPantry.length > 0 ? dbPantry : (body.pantry ?? []));

    const decision = await decideMeal({
      dish: body.dish,
      ingredients: body.ingredients,
      pantry: effectivePantry,
      cookMinutes: body.cookMinutes,
      minutesAvailable: body.minutesAvailable,
      budgetRupees: body.budgetRupees,
    });

    const tools: ToolCall[] = [];
    const basket: { skuId: string; spinId: string; name: string; unit: string; price: number; qty: number }[] = [];
    let swiggyConnected = true;
    let pricingNote: string | undefined;

    try {
      if (decision.decision === 'cook' && decision.missing.length > 0) {
        // Three live searches per verdict keeps latency and Swiggy rate limits sane.
        for (const gap of decision.missing.slice(0, 3)) {
          const query = gap.quantity && gap.quantity !== '1' ? `${gap.name} ${gap.quantity}` : gap.name;
          const { data, call } = await mcpIntent('searchProducts', { query }, userId);
          tools.push(call);
          const pick = bestVariant(productList(data), gap.name);
          if (pick) {
            basket.push({ ...pick, qty: 1 });
          }
        }
      }

      if (body.autoCart && basket.length > 0) {
        const { call } = await mcpIntent(
          'updateCart',
          { items: basket.map((b) => ({ skuId: b.skuId, spinId: b.spinId, qty: b.qty, quantity: b.qty })) },
          userId,
        );
        tools.push(call);
        // The cart changed, so any cached cart read is stale.
        forgetReadCache();
      }
    } catch (err) {
      // The verdict is the product; live pricing is an enhancement. Swiggy being
      // throttled or unconnected must degrade the basket, never hide the decision.
      if (!(err instanceof ApiError)) throw err;
      if (err.status === 428) swiggyConnected = false;
      else if (err.status === 429 || err.status === 501 || err.status === 502) {
        pricingNote =
          err.status === 429
            ? 'Swiggy is rate-limiting us right now, so these gap prices are estimates. Try again in a minute for live SKUs.'
            : 'Swiggy could not price these items just now, so these gap prices are estimates.';
      } else throw err;
    }

    const estimatedTotal = decision.missing.reduce((sum, g) => sum + g.estPrice, 0);
    const basketTotal =
      basket.length > 0 ? basket.reduce((sum, b) => sum + b.price * b.qty, 0) : estimatedTotal;

    res.json({
      ...decision,
      basket,
      basketTotal,
      estimatedTotal,
      livePriced: basket.length > 0,
      budgetFits: basketTotal <= body.budgetRupees,
      swiggyConnected,
      ...(pricingNote ? { pricingNote } : {}),
      toolCalls: tools,
      mcp: mcpStatus(userId),
    });
  }),
);

/**
 * Fills the pantry from the user's existing Instamart order history via MCP
 * `get_orders`, so scanning becomes an enhancement rather than a chore.
 */
router.post(
  '/pantry-import',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { data, call } = await mcpIntent('orderHistory', { limit: 5 }, userId);
    const orders = (data as { orders?: { items?: { name: string; quantity?: string }[] }[] }).orders ?? [];

    const seen = new Set<string>();
    let added = 0;
    const now = new Date().toISOString();

    for (const order of orders) {
      for (const item of order.items ?? []) {
        const key = item.name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const existing = db
          .prepare('SELECT id FROM stock_items WHERE user_id = ? AND lower(name) = ?')
          .get(userId, key);
        if (existing) continue;
        db.prepare(
          'INSERT INTO stock_items (id,user_id,name,quantity,unit,category,status,source,confidence,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        ).run(randomUUID(), userId, item.name, item.quantity ?? '1', '', 'Order history', 'available', 'order_history', null, now);
        added += 1;
      }
    }

    res.json({ added, ordersScanned: orders.length, toolCall: call, mcp: mcpStatus(userId) });
  }),
);

/** Monthly savings and waste-prevented receipt, derived from real logged activity. */
router.get(
  '/receipt',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const month = typeof req.query.month === 'string' ? req.query.month : new Date().toISOString().slice(0, 7);

    const logs = db
      .prepare('SELECT log_date, meals_logged FROM activity_logs WHERE user_id = ? AND log_date LIKE ?')
      .all(userId, `${month}%`) as { log_date: string; meals_logged: number }[];
    const mealsCooked = logs.reduce((sum, l) => sum + l.meals_logged, 0);
    const orders = db
      .prepare('SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS spend FROM swiggy_orders WHERE user_id = ? AND created_at LIKE ?')
      .get(userId, `${month}%`) as { n: number; spend: number };

    const rupeesSaved = mealsCooked * 180;
    const kgFoodSaved = Math.round(mealsCooked * 0.35 * 10) / 10;
    const deliveriesAvoided = mealsCooked;

    res.json({
      month,
      mealsCooked,
      healthyDays: logs.filter((l) => l.meals_logged >= 2).length,
      daysTracked: logs.length,
      rupeesSaved,
      kgFoodSaved,
      deliveriesAvoided,
      co2SavedKg: Math.round(deliveriesAvoided * 2.4 * 10) / 10,
      swiggyOrders: orders.n,
      swiggySpend: Math.round(orders.spend),
    });
  }),
);

export default router;
