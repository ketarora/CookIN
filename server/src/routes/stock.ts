import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';
import { rateLimit } from '../lib/rateLimit';
import { recognizeIngredients } from '../services/RecognitionService';

const router = Router();
router.use(requireAuth);
const scanLimiter = rateLimit({ windowMs: 60_000, max: 6 });

const itemSchema = z.object({
  name: z.string().min(1).max(80),
  quantity: z.string().max(40).default('1'),
  unit: z.string().max(20).default(''),
  category: z.string().max(60).default('Other'),
  status: z.enum(['available', 'to_buy']).default('available'),
});
const patchSchema = itemSchema.partial().extend({ id: z.string().uuid() });
const scanSchema = z.object({
  imageBase64: z.string().min(100).max(11_000_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

type StockRow = {
  id: string; name: string; quantity: string | null; unit: string | null;
  category: string; status: string; source: string; confidence: number | null;
};

/** Maps a database row to the client's stock item shape. */
function toItem(row: StockRow) {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity ?? '1',
    unit: row.unit ?? '',
    category: row.category,
    status: row.status,
    source: row.source,
    confidence: row.confidence,
  };
}

/** Lists the caller's stock, grouped by category for the stocklist screen. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { id } = (req as AuthedRequest).user;
    const rows = db
      .prepare('SELECT id,name,quantity,unit,category,status,source,confidence FROM stock_items WHERE user_id = ? ORDER BY category, name')
      .all(id) as StockRow[];
    const items = rows.map(toItem);
    res.json({ items, available: items.filter((i) => i.status === 'available').length });
  }),
);

/** Adds one manually entered ingredient. */
router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(itemSchema, req.body);
    const id = randomUUID();
    db.prepare(
      'INSERT INTO stock_items (id,user_id,name,quantity,unit,category,status,source,confidence,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
    ).run(id, userId, body.name, body.quantity, body.unit, body.category, body.status, 'manual', null, new Date().toISOString());
    res.status(201).json({ item: { id, ...body, source: 'manual', confidence: null } });
  }),
);

/** Updates availability, quantity or category of a stock item. */
router.patch(
  '/items',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(patchSchema, req.body);
    const existing = db
      .prepare('SELECT id FROM stock_items WHERE id = ? AND user_id = ?')
      .get(body.id, userId);
    if (!existing) {
      res.status(404).json({ error: 'Stock item not found' });
      return;
    }
    const fields: string[] = [];
    const values: (string | null)[] = [];
    for (const key of ['name', 'quantity', 'unit', 'category', 'status'] as const) {
      if (body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(body[key] as string);
      }
    }
    if (fields.length) db.prepare(`UPDATE stock_items SET ${fields.join(', ')} WHERE id = ?`).run(...values, body.id);
    res.json({ ok: true });
  }),
);

/** Deletes a stock item. */
router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    db.prepare('DELETE FROM stock_items WHERE id = ? AND user_id = ?').run(String(req.params.id), userId);
    res.json({ ok: true });
  }),
);

/**
 * Scans a fridge photo with the vision model and upserts what it finds.
 * Low-confidence detections are returned separately and must be confirmed in the UI.
 */
router.post(
  '/scan',
  scanLimiter,
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(scanSchema, req.body);

    const detected = await recognizeIngredients(body.imageBase64, body.mimeType);
    const now = new Date().toISOString();
    const inserted: ReturnType<typeof toItem>[] = [];

    // Per ARCHITECTURE.md §3: never silently trust a low-confidence detection.
    // Only confident items are saved; the rest come back for the user to confirm.
    const CONFIRM_BELOW = 0.55;
    const confident = detected.filter((item) => item.confidence >= CONFIRM_BELOW);
    const needsConfirmation = detected.filter((item) => item.confidence < CONFIRM_BELOW);

    for (const item of confident) {
      const existing = db
        .prepare('SELECT id FROM stock_items WHERE user_id = ? AND lower(name) = lower(?)')
        .get(userId, item.name) as { id: string } | undefined;

      if (existing) {
        db.prepare('UPDATE stock_items SET quantity = ?, source = ?, confidence = ? WHERE id = ?')
          .run(item.quantity, 'scan', item.confidence, existing.id);
        continue;
      }
      const id = randomUUID();
      db.prepare(
        'INSERT INTO stock_items (id,user_id,name,quantity,unit,category,status,source,confidence,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      ).run(id, userId, item.name, item.quantity, item.unit, item.category, 'available', 'scan', item.confidence, now);
      inserted.push({
        id, name: item.name, quantity: item.quantity, unit: item.unit,
        category: item.category, status: 'available', source: 'scan', confidence: item.confidence,
      });
    }

    res.json({
      detected: detected.length,
      added: inserted.length,
      items: inserted,
      needsConfirmation,
    });
  }),
);

export default router;
