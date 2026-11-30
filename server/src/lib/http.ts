import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodSchema } from 'zod';

/** An error carrying an HTTP status and a client-safe message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Wraps an async route so rejected promises reach the error middleware. */
export function asyncHandler<T extends Request>(
  fn: (req: T, res: Response) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req as T, res).catch(next);
  };
}

/** Parses and returns a validated body, throwing a 400 with field details on failure. */
export function parseBody<S extends ZodSchema>(schema: S, body: unknown): S['_output'] {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, 'Invalid request body', result.error.flatten().fieldErrors);
  }
  return result.data;
}

/** Parses and returns validated query params. */
export function parseQuery<S extends ZodSchema>(schema: S, query: unknown): S['_output'] {
  const result = schema.safeParse(query);
  if (!result.success) {
    throw new ApiError(400, 'Invalid query parameters', result.error.flatten().fieldErrors);
  }
  return result.data;
}

/** Converts thrown values into a consistent JSON error envelope. */
export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Invalid request', details: err.flatten().fieldErrors });
    return;
  }
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unknown error';
  const status = message.includes('UNIQUE constraint failed') ? 409 : 500;
  if (status === 500) console.error('[api:error]', err);
  res.status(status).json({ error: status === 409 ? 'Already exists' : 'Internal server error' });
}
