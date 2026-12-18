import type { NextFunction, Request, Response } from 'express';
import { ApiError } from './http';

type Bucket = { count: number; resetAt: number };

/**
 * Fixed-window limiter. In-memory is correct for a single-instance prototype;
 * swap for Redis when this runs on more than one node (ARCHITECTURE.md §5).
 */
export function rateLimit(options: { windowMs: number; max: number; key?: (req: Request) => string }) {
  const buckets = new Map<string, Bucket>();
  const { windowMs, max } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = options.key?.(req) ?? req.ip ?? 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      // Keep the map bounded on a long-running process: sweep expired windows.
      if (buckets.size > 5_000) {
        for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    bucket.count += 1;
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    if (bucket.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      next(new ApiError(429, 'Too many requests — please slow down'));
      return;
    }
    next();
  };
}
