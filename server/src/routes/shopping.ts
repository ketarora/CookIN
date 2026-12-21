import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';

const router = Router();
router.use(requireAuth);

const bulkSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        quantity: z.string().max(40).default('1 pack'),
        addedFrom: z.string().max(40).default('manual'),
      }),
    )
    .min(1)
    .max(30),
});

const patchSchema = z.object({
  purchased: z.boolean(),
});

type ShopRow = {
  id: string;
  name: string;
  quantity: string | null;
  added_from: string;
  purchased: number;
};

function toShopItem(row: ShopRow) {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity ?? '1 pack',
    addedFrom: row.added_from,
    purchased: Boolean(row.purchased),
  };
}

/** Lists the user's shopping list backed by SQLite. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const rows = db
      .prepare('SELECT id,name,quantity,added_from,purchased FROM shopping_list_items WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as ShopRow[];
    res.json({ items: rows.map(toShopItem) });
  }),
);

/** Inserts one or more shopping-list items, skipping case-insensitive duplicates. */
router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(bulkSchema, req.body);
    const existing = db
      .prepare('SELECT lower(name) AS key FROM shopping_list_items WHERE user_id = ?')
      .all(userId) as { key: string }[];
    const seen = new Set(existing.map((r) => r.key));
    const inserted: ReturnType<typeof toShopItem>[] = [];
    const now = new Date().toISOString();

    for (const item of body.items) {
      const name = item.name.trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const id = randomUUID();
      db.prepare(
        'INSERT INTO shopping_list_items (id,user_id,name,quantity,added_from,purchased,created_at) VALUES (?,?,?,?,?,?,?)',
      ).run(id, userId, name, item.quantity, item.addedFrom, 0, now);
      inserted.push({ id, name, quantity: item.quantity, addedFrom: item.addedFrom, purchased: false });
    }
    res.status(201).json({ items: inserted });
  }),
);

/** Toggles purchased status on a single shopping item. */
router.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(patchSchema, req.body);
    const result = db
      .prepare('UPDATE shopping_list_items SET purchased = ? WHERE id = ? AND user_id = ?')
      .run(body.purchased ? 1 : 0, String(req.params.id), userId);
    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Shopping item not found' });
      return;
    }
    res.json({ ok: true });
  }),
);

/** Marks every shopping-list item for the caller as purchased. */
router.post(
  '/mark-all',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    db.prepare('UPDATE shopping_list_items SET purchased = 1 WHERE user_id = ?').run(userId);
    res.json({ ok: true });
  }),
);

/** Clears purchased items after a market run. */
router.delete(
  '/purchased',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    db.prepare('DELETE FROM shopping_list_items WHERE user_id = ? AND purchased = 1').run(userId);
    res.json({ ok: true });
  }),
);

/** Deletes one shopping-list item by id. */
router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    db.prepare('DELETE FROM shopping_list_items WHERE id = ? AND user_id = ?').run(String(req.params.id), userId);
    res.json({ ok: true });
  }),
);

export default router;

