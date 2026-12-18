import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { asyncHandler, parseBody } from '../lib/http';
import { requireAuth, type AuthedRequest } from '../lib/auth';
import { config } from '../config';
import { seedDemoHistory } from '../seed/demoHistory';

const router = Router();
router.use(requireAuth);

/**
 * Gives a pre-existing demo account its starter history on first read.
 * Accounts created before seeding existed would otherwise open Track and
 * Monthly on an empty grid, which reads as a broken screen rather than a new one.
 */
function ensureHistory(userId: string): void {
  if (!config.SEED_DEMO_HISTORY) return;
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId) as { email: string } | undefined;
  // Demo accounts only; a real account must start with an empty log.
  if (!user || !(user.email.startsWith('demo-') || user.email === 'demo@cookin.app')) return;
  const row = db.prepare('SELECT COUNT(*) AS n FROM activity_logs WHERE user_id = ?').get(userId) as {
    n: number;
  };
  if (row.n === 0) seedDemoHistory(userId);
}

const logSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mealsLogged: z.coerce.number().int().min(0).max(10),
  caloriesConsumed: z.coerce.number().min(0).max(10_000).default(0),
});

/** Lists recent activity, newest first — backs the daily, weekly and monthly views. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    ensureHistory(userId);
    const limit = Math.min(Number(req.query.limit ?? 31) || 31, 120);
    const rows = db
      .prepare('SELECT log_date, meals_logged, calories_consumed, healthy FROM activity_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT ?')
      .all(userId, limit) as { log_date: string; meals_logged: number; calories_consumed: number; healthy: number }[];
    const logs = rows.map((r) => ({
      date: r.log_date,
      mealsLogged: r.meals_logged,
      caloriesConsumed: r.calories_consumed,
      healthy: Boolean(r.healthy),
    }));
    res.json({ logs, streak: computeStreak(logs.map((l) => l.date)) });
  }),
);

/** Upserts today's log; a day counts as healthy at two or more home-cooked meals. */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { id: userId } = (req as AuthedRequest).user;
    const body = parseBody(logSchema, req.body);
    const date = body.date ?? new Date().toISOString().slice(0, 10);
    const healthy = body.mealsLogged >= 2 ? 1 : 0;

    db.prepare(
      `INSERT INTO activity_logs (id,user_id,log_date,meals_logged,calories_consumed,healthy)
       VALUES (?,?,?,?,?,?)
       ON CONFLICT(user_id, log_date) DO UPDATE SET
         meals_logged = excluded.meals_logged,
         calories_consumed = excluded.calories_consumed,
         healthy = excluded.healthy`,
    ).run(randomUUID(), userId, date, body.mealsLogged, body.caloriesConsumed, healthy);

    res.status(201).json({ ok: true, date, mealsLogged: body.mealsLogged, healthy: Boolean(healthy) });
  }),
);

/** Counts consecutive logged days ending today. */
function computeStreak(dates: string[]): number {
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (!set.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default router;
