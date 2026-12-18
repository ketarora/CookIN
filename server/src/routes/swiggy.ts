import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';
import { mcpAddresses, mcpEcosystem, mcpIntent, mcpStatus, mcpTools, type ToolCall } from '../mcp';
import { beginAuth, completeAuth, disconnect, redirectUri, sessionInfo } from '../mcp/oauth';
import { forgetClients, forgetReadCache, type Domain } from '../mcp/client';
import { clearToolCache } from '../mcp/resolve';
import { normalizeCart } from '../mcp/cart';
import { clearTrace, readTrace } from '../mcp/trace';
import { bestVariant, productList } from '../services/sku';

const router = Router();

/**
 * Turns a Swiggy business rejection into something the UI can explain.
 * A delivery-zone miss is not a bug in the app, and saying so is more useful
 * than a generic "checkout failed".
 */
function blockReason(message: string | undefined): { reason: string; message: string } {
  const text = message ?? 'Swiggy rejected the request';
  if (/serviceable|delivery address/i.test(text)) {
    return {
      reason: 'address_not_serviceable',
      message:
        'None of the saved Swiggy addresses is inside an Instamart delivery zone right now, so the cart cannot be written. Live prices and SKUs are real; add a serviceable address in Swiggy to check out.',
    };
  }
  return { reason: 'tool_error', message: text };
}

const searchSchema = z.object({ query: z.string().min(1).max(80) });
const cartSchema = z.object({
  items: z
    .array(
      z.object({
        skuId: z.string().min(1),
        spinId: z.string().min(1).optional(),
        qty: z.coerce.number().int().min(0).max(20),
      }),
    )
    .min(1)
    .max(20),
});
const foodSchema = z.object({
  dishName: z.string().min(1).max(120),
  price: z.coerce.number().min(1).max(5000),
  restaurantName: z.string().max(120).default('Swiggy partner'),
});

/* ---------------- OAuth connect flow ---------------- */

/** Returns the Swiggy approval URL the browser must open. */
router.post(
  '/connect',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { url } = await beginAuth(userId);
    res.json({ url, redirectUri: redirectUri() });
  }),
);

/** OAuth redirect target. Unauthenticated by design: the signed state identifies the user. */
router.get(
  '/callback',
  asyncHandler(async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const denied = typeof req.query.error === 'string' ? req.query.error : '';

    const escapeHtml = (value: string) =>
      value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);
    const page = (title: string, body: string, ok: boolean) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff7f5;
    font-family:'Nunito Sans',system-ui,sans-serif;color:#454545}
  .card{max-width:420px;padding:32px;border-radius:14px;background:#fff;
    box-shadow:0 0 0 1px rgba(252,93,75,.25),0 12px 40px -24px rgba(0,0,0,.3);text-align:center}
  h1{font-size:22px;margin:0 0 8px;letter-spacing:-.02em;color:#2f3033}
  p{font-size:13.5px;line-height:1.5;color:#878787;margin:0}
  .dot{width:44px;height:44px;border-radius:99px;display:grid;place-items:center;margin:0 auto 14px;
    background:${ok ? '#cbf263' : '#fff2ef'};color:${ok ? '#4b5a14' : '#d8402c'};font-size:22px;font-weight:800}
</style></head>
<body><div class="card"><div class="dot">${ok ? '✓' : '!'}</div>
<h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></div></body></html>`;

    if (denied || !code || !state) {
      res.status(400).send(page('Not connected', 'Swiggy access was not approved. Return to Cook In and try again.', false));
      return;
    }
    try {
      await completeAuth(code, state);
      res.send(page('Swiggy connected', 'You can close this tab and return to Cook In.', true));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not finish connecting';
      res.status(400).send(page('Connection failed', message, false));
    }
  }),
);

/** Reports the current connection without exposing token material. */
router.get(
  '/session',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    res.json({ ...sessionInfo(userId), ...mcpStatus(userId) });
  }),
);

/** Clears the stored Swiggy session. */
router.delete(
  '/session',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    disconnect(userId);
    forgetClients(userId);
    clearToolCache(userId);
    clearTrace(userId);
    res.json({ connected: false });
  }),
);

/* ---------------- live capability calls ---------------- */

router.use(requireAuth);

/** Connection state plus all 4 Builders Club MCP servers (Food, Instamart, Dineout, Scenes). */
router.get(
  '/ecosystem',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    res.json(await mcpEcosystem(userId));
  }),
);

/** Sanitized trace log of real MCP tool discovery and tool calls for this session. */
router.get(
  '/trace',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    res.json({ status: mcpStatus(userId), trace: readTrace(userId) });
  }),
);

/** Connection state plus how many tools the account exposes. */
router.get(
  '/status',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    res.json(mcpStatus(userId));
  }),
);

/** Delivery addresses on the connected account — cart writes and checkout need one. */
router.get(
  '/addresses',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    res.json({ addresses: await mcpAddresses(userId) });
  }),
);

/** Lists the tools the connected Swiggy account can call on a domain (default instamart). */
router.get(
  '/tools',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain : 'instamart';
    const domain: Domain =
      rawDomain === 'food' || rawDomain === 'dineout' || rawDomain === 'scenes' ? rawDomain : 'instamart';
    res.json({ domain, tools: await mcpTools(userId, domain) });
  }),
);

/** Resolves ingredient names (e.g. from Shop list) to live Instamart SKUs and adds them to cart. */
router.post(
  '/bulk-cart',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(
      z.object({ items: z.array(z.object({ name: z.string().min(1).max(80), quantity: z.string().optional() })).min(1).max(20) }),
      req.body,
    );
    const toolCalls: ToolCall[] = [];
    const matched: { skuId: string; spinId: string; name: string; price: number; qty: number }[] = [];
    const unmatched: string[] = [];

    for (const entry of body.items) {
      const q = entry.quantity ? `${entry.name} ${entry.quantity}` : entry.name;
      const { data, call } = await mcpIntent('searchProducts', { query: q }, userId);
      toolCalls.push(call);
      // Same scoring as the verdict basket: relevance beats result order.
      const pick = bestVariant(productList(data), entry.name);
      if (pick) matched.push({ ...pick, qty: 1 });
      else unmatched.push(entry.name);
    }

    if (matched.length === 0) {
      res.json({ added: 0, items: [], unmatched, toolCalls });
      return;
    }

    const { data, call } = await mcpIntent(
      'updateCart',
      { items: matched.map((m) => ({ skuId: m.skuId, spinId: m.spinId, qty: m.qty, quantity: m.qty })) },
      userId,
    );
    toolCalls.push(call);
    // The write invalidates any cached cart read.
    forgetReadCache();
    res.json({
      ...(data as Record<string, unknown>),
      added: call.ok ? matched.length : 0,
      items: matched,
      unmatched,
      toolCalls,
    });
  }),
);

/** Searches Instamart skus for the basket builder. */
router.post(
  '/search',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { query } = parseBody(searchSchema, req.body);
    const { data, call } = await mcpIntent('searchProducts', { query }, userId);
    res.json({ ...(data as Record<string, unknown>), toolCall: call });
  }),
);

/** Adds skus to the Swiggy cart and returns the updated bill. */
router.post(
  '/cart',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(cartSchema, req.body);
    // Swiggy's cart expects quantity; qty is kept for the app's own shape.
    const items = body.items.map((item) => ({
      skuId: item.skuId,
      spinId: item.spinId ?? item.skuId,
      qty: item.qty,
      quantity: item.qty,
    }));
    const { call } = await mcpIntent('updateCart', { items }, userId);
    // The write invalidates any cached read, or we would render the old bill.
    forgetReadCache();
    // Re-read so the client always renders the server's bill, not an optimistic guess.
    const { data: cart, call: cartCall } = await mcpIntent('viewCart', {}, userId);
    const lastCall = cartCall.ok ? call : cartCall;
    res.json({
      ...normalizeCart(cart),
      toolCall: lastCall,
      ...(lastCall.ok ? {} : { blocked: blockReason(lastCall.error) }),
    });
  }),
);

/** Reads the current cart and bill. */
router.get(
  '/cart',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { data, call } = await mcpIntent('viewCart', {}, userId);
    res.json({
      ...normalizeCart(data),
      toolCall: call,
      ...(call.ok ? {} : { blocked: blockReason(call.error) }),
    });
  }),
);

/** Places the Instamart order and records it locally for the receipt. */
router.post(
  '/checkout',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { data, call } = await mcpIntent('checkout', {}, userId);
    forgetReadCache();
    const order = data as { orderId?: string; order_id?: string; total?: number; items?: unknown };
    const ref = order.orderId ?? order.order_id;

    // Only record an order Swiggy actually accepted, and say why when it did not.
    if (call.ok && ref) {
      db.prepare(
        'INSERT INTO swiggy_orders (id,user_id,order_ref,kind,total,items,status,transport,created_at) VALUES (?,?,?,?,?,?,?,?,?)',
      ).run(
        randomUUID(), userId, ref, 'instamart', Number(order.total ?? 0),
        JSON.stringify(order.items ?? []), 'CONFIRMED', 'live', new Date().toISOString(),
      );
    }
    if (!call.ok) {
      res.status(422).json({ error: call.error ?? 'Swiggy rejected the order', blocked: blockReason(call.error), toolCall: call });
      return;
    }
    res.json({ ...order, orderId: ref, toolCall: call });
  }),
);

/** Places a food delivery order through the Food MCP server. */
router.post(
  '/order-food',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(foodSchema, req.body);
    const { data, call } = await mcpIntent(
      'placeFoodOrder',
      { dishName: body.dishName, price: body.price, restaurantName: body.restaurantName },
      userId,
    );
    const order = data as { orderId?: string; order_id?: string; total?: number };
    const ref = order.orderId ?? order.order_id;
    if (ref) {
      db.prepare(
        'INSERT INTO swiggy_orders (id,user_id,order_ref,kind,total,items,status,transport,created_at) VALUES (?,?,?,?,?,?,?,?,?)',
      ).run(
        randomUUID(), userId, ref, 'food', Number(order.total ?? body.price), JSON.stringify([{ name: body.dishName }]),
        'CONFIRMED', 'live', new Date().toISOString(),
      );
    }
    res.json({ ...order, orderId: ref, toolCall: call });
  }),
);

/** Reads live delivery status for an order. */
router.get(
  '/track/:orderId',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const { data, call } = await mcpIntent('deliveryStatus', { orderId: String(req.params.orderId) }, userId);
    res.json({ ...(data as Record<string, unknown>), toolCall: call });
  }),
);

/** Restaurants and dishes available for the order-it fallback. */
router.post(
  '/restaurants',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const { data, call } = await mcpIntent('searchRestaurants', { query }, userId);
    res.json({ ...(data as Record<string, unknown>), toolCall: call });
  }),
);

/** Searches Dineout tables via Swiggy Dineout MCP server. */
router.post(
  '/dineout',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const { data, call } = await mcpIntent('searchDineout', { query }, userId);
    res.json({ ...(data as Record<string, unknown>), toolCall: call });
  }),
);

/** Searches Scenes experiences via Swiggy Scenes MCP server. */
router.post(
  '/scenes',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const { data, call } = await mcpIntent('searchScenes', { query }, userId);
    res.json({ ...(data as Record<string, unknown>), toolCall: call });
  }),
);

/** Order history persisted for this user, used by the receipt. */
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const orders = db
      .prepare('SELECT order_ref, kind, total, status, transport, created_at FROM swiggy_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 25')
      .all(userId);
    res.json({ orders });
  }),
);

export default router;
