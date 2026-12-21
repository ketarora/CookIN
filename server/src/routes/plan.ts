import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { ApiError, asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';

const router = Router();
router.use(requireAuth);

const entrySchema = z.object({
  recipeId: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/i),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealSlot: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
});
const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped']),
});

/** Lists the caller's planned meals with recipe titles resolved. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const entries = db
      .prepare(
        `SELECT e.id, e.recipe_id, e.scheduled_date, e.meal_slot, e.status, r.title, r.hero_image, r.cook_minutes, r.calories
         FROM meal_plan_entries e LEFT JOIN recipes r ON r.id = e.recipe_id
         WHERE e.user_id = ? ORDER BY e.scheduled_date, e.meal_slot`,
      )
      .all(userId);
    res.json({ entries });
  }),
);

/** Schedules a recipe into a date and meal slot. */
router.post(
  '/entries',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(entrySchema, req.body);
    const id = randomUUID();
    // One meal per slot per day: rescheduling replaces the earlier choice.
    db.prepare('DELETE FROM meal_plan_entries WHERE user_id = ? AND scheduled_date = ? AND meal_slot = ?')
      .run(userId, body.scheduledDate, body.mealSlot);
    db.prepare(
      'INSERT INTO meal_plan_entries (id,user_id,recipe_id,scheduled_date,meal_slot,status,created_at) VALUES (?,?,?,?,?,?,?)',
    ).run(id, userId, body.recipeId, body.scheduledDate, body.mealSlot, 'pending', new Date().toISOString());
    res.status(201).json({ entry: { id, ...body, status: 'pending' } });
  }),
);

/** Updates a planned meal's status as the user cooks or skips it. */
router.patch(
  '/entries',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(patchSchema, req.body);
    const result = db.prepare('UPDATE meal_plan_entries SET status = ? WHERE id = ? AND user_id = ?')
      .run(body.status, body.id, userId);
    if (Number(result.changes) === 0) throw new ApiError(404, 'Plan entry not found');
    res.json({ ok: true });
  }),
);

export default router;
