import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db';
import { ApiError, asyncHandler, parseBody } from '../lib/http';
import { issueTokens, requireAuth, revokeAllForUser, rotateRefreshToken, type AuthedRequest } from '../lib/auth';
import { rateLimit } from '../lib/rateLimit';
import { config } from '../config';
import { seedDemoHistory } from '../seed/demoHistory';
import { seedStarterPlanAndShopping } from '../seed/demoStarter';

/** Only prototype demo accounts get seeded history; real signups start empty. */
export function isDemoAccount(email: string): boolean {
  return email.startsWith('demo-') || email === 'demo@cookin.app';
}

const router = Router();
const authLimiter = rateLimit({ windowMs: 60_000, max: 180 });

const signupSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  displayName: z.string().min(2).max(60),
  segment: z.enum(['beginner', 'hustler', 'health_enthusiast']).default('beginner'),
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const refreshSchema = z.object({ refreshToken: z.string().min(10) });

/** Creates an account and returns a token pair plus the public user shape. */
router.post(
  '/signup',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(signupSchema, req.body);
    const email = body.email.toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) throw new ApiError(409, 'An account with that email already exists');

    const id = randomUUID();
    const hash = await bcrypt.hash(body.password, 10);
    db.prepare(
      'INSERT INTO users (id,email,password_hash,display_name,segment,created_at) VALUES (?,?,?,?,?,?)',
    ).run(id, email, hash, body.displayName, body.segment, new Date().toISOString());

    // Demo accounts only: starter rows make the plan, shop list and receipt reviewable.
    if (isDemoAccount(email)) {
      seedStarterPlanAndShopping(id);
      if (config.SEED_DEMO_HISTORY) seedDemoHistory(id);
    }

    const user = { id, email, displayName: body.displayName, segment: body.segment };
    res.status(201).json({ user, ...issueTokens(user) });
  }),
);

/** Verifies credentials and returns a token pair. */
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(loginSchema, req.body);
    const row = db
      .prepare('SELECT id,email,password_hash,display_name,segment FROM users WHERE email = ?')
      .get(body.email.toLowerCase()) as
      | { id: string; email: string; password_hash: string; display_name: string; segment: string }
      | undefined;
    if (!row || !(await bcrypt.compare(body.password, row.password_hash))) {
      throw new ApiError(401, 'Email or password is incorrect');
    }
    const user = { id: row.id, email: row.email, displayName: row.display_name, segment: row.segment };
    res.json({ user, ...issueTokens(user) });
  }),
);

/** Rotates a refresh token for a fresh pair. */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { refreshToken } = parseBody(refreshSchema, req.body);
    res.json(rotateRefreshToken(refreshToken));
  }),
);

/** Signs out by revoking every refresh token for the caller. */
router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    revokeAllForUser((req as AuthedRequest).user.id);
    res.json({ ok: true });
  }),
);

/** Returns the signed-in user's profile. */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: (req as AuthedRequest).user });
  }),
);

/** Cascades deletion of all user data, per the privacy requirement. */
router.delete(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = (req as AuthedRequest).user;
    for (const table of [
      'refresh_tokens',
      'stock_items',
      'meal_plan_entries',
      'activity_logs',
      'shopping_list_items',
      'swiggy_orders',
      'swiggy_sessions',
      'swiggy_pending',
    ]) {
      db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(id);
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ ok: true, deleted: true });
  }),
);

export default router;
