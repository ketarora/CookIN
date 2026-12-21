import { createHash, randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { db } from '../db';
import { ApiError } from './http';

export type AuthedUser = { id: string; email: string; displayName: string; segment: string };
export type AuthedRequest = Request & { user: AuthedUser };

const ACCESS_TTL = '30m';
const REFRESH_TTL_DAYS = 30;

/** Hashes a refresh token before storage so a database leak cannot mint sessions. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Issues a short-lived access token plus a rotating refresh token for the given user. */
export function issueTokens(user: AuthedUser): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, name: user.displayName, segment: user.segment },
    config.JWT_SECRET,
    { expiresIn: ACCESS_TTL },
  );
  const refreshToken = randomUUID() + randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 86_400_000).toISOString();
  db.prepare('INSERT INTO refresh_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)').run(
    randomUUID(), user.id, hashToken(refreshToken), expiresAt,
  );
  return { accessToken, refreshToken };
}

/** Exchanges a valid, unrevoked refresh token for a fresh token pair (rotation). */
export function rotateRefreshToken(token: string): { accessToken: string; refreshToken: string } {
  const row = db
    .prepare('SELECT id, user_id, expires_at, revoked FROM refresh_tokens WHERE token_hash = ?')
    .get(hashToken(token)) as
    | { id: string; user_id: string; expires_at: string; revoked: number }
    | undefined;

  if (!row || row.revoked || new Date(row.expires_at) < new Date()) {
    throw new ApiError(401, 'Refresh token is invalid or expired');
  }
  db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?').run(row.id);

  const user = db
    .prepare('SELECT id, email, display_name, segment FROM users WHERE id = ?')
    .get(row.user_id) as
    | { id: string; email: string; display_name: string; segment: string }
    | undefined;
  if (!user) throw new ApiError(401, 'Account no longer exists');

  return issueTokens({
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    segment: user.segment,
  });
}

/** Revokes every refresh token for a user (sign-out everywhere, and account deletion). */
export function revokeAllForUser(userId: string): void {
  db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(userId);
}

/** Express middleware: default-closed, requires a valid Bearer access token. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new ApiError(401, 'Missing bearer token'));
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), config.JWT_SECRET) as jwt.JwtPayload;
    if (typeof payload.sub !== 'string') throw new Error('bad subject');
    const exists = db.prepare('SELECT 1 FROM users WHERE id = ?').get(payload.sub);
    if (!exists) throw new Error('account deleted');
    (req as AuthedRequest).user = {
      id: payload.sub,
      email: String(payload.email ?? ''),
      displayName: String(payload.name ?? ''),
      segment: String(payload.segment ?? 'beginner'),
    };
    next();
  } catch (err) {
    console.warn('[auth] rejected token on', req.method, req.originalUrl, err instanceof Error ? err.message : err);
    next(new ApiError(401, 'Access token is invalid or expired'));
  }
}
