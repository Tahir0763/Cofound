import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { fieldErrors } from './validation.js';

/** An error with a plain-language message that is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function validate<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const r = schema.safeParse(body);
  if (!r.success) {
    throw new ApiError(422, 'VALIDATION', 'Some details need fixing. Check the highlighted fields.', fieldErrors(r.error));
  }
  return r.data;
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, fields: err.fields } });
    return;
  }
  if (err && typeof err === 'object' && 'type' in err && (err as { type: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'BAD_JSON', message: 'The request could not be read. Refresh the page and try again.' } });
    return;
  }
  // Never leak internals (or idea text) into responses or logs.
  console.error('[server] unexpected error:', err instanceof Error ? err.message : 'unknown');
  res.status(500).json({
    error: { code: 'SERVER', message: 'Something went wrong on our side. Your saved work is safe. Try again in a moment.' },
  });
}
