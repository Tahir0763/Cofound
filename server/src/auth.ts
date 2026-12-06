import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { db, now } from './db.js';
import { ApiError } from './http.js';

export interface UserRow {
  id: string;
  name: string | null;
  email: string | null;
  password_hash: string | null;
  is_guest: number;
  token_version: number;
  created_at: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserRow;
    }
  }
}

export const newId = (prefix: string) => `${prefix}_${crypto.randomBytes(9).toString('base64url')}`;

export function issueToken(user: UserRow) {
  return jwt.sign({ sub: user.id, v: user.token_version }, config.jwtSecret, {
    expiresIn: user.is_guest ? '90d' : '7d',
  });
}

export function publicUser(u: UserRow) {
  return { id: u.id, name: u.name, email: u.email, isGuest: !!u.is_guest };
}

export function createGuest(): UserRow {
  const id = newId('usr');
  db.prepare(`INSERT INTO users (id, is_guest, created_at) VALUES (?, 1, ?)`).run(id, now());
  db.prepare(`INSERT INTO settings (user_id) VALUES (?)`).run(id);
  return getUser(id)!;
}

export function getUser(id: string): UserRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as unknown as UserRow | undefined;
}

/** Attach the user when a valid token is present, but never block (used by sign-in after a session expires). */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), config.jwtSecret) as { sub: string; v: number };
      const user = getUser(payload.sub);
      if (user && user.token_version === payload.v) req.user = user;
    } catch {
      /* ignore: signing in replaces the token anyway */
    }
  }
  next();
}

/** Every /api route except auth and health needs a token. Guests get one automatically on first launch. */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return next(new ApiError(401, 'NO_SESSION', 'Please start CoFound again to continue.'));
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: string; v: number };
    const user = getUser(payload.sub);
    if (!user || user.token_version !== payload.v) throw new Error('stale');
    req.user = user;
    next();
  } catch (e) {
    const expired = e instanceof jwt.TokenExpiredError;
    next(
      new ApiError(
        401,
        'SESSION_EXPIRED',
        expired
          ? 'Your session has ended for your security. Sign in again to continue — your plans are saved.'
          : 'Your session is no longer valid. Sign in again to continue — your plans are saved.',
      ),
    );
  }
}
