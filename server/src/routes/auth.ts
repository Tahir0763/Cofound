import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { db } from '../db.js';
import { ApiError, validate } from '../http.js';
import { createGuest, getUser, issueToken, optionalAuth, publicUser, requireAuth, type UserRow } from '../auth.js';
import { loginSchema, profileSchema, signupSchema } from '../validation.js';

export const authRouter = Router();

/** Five wrong sign-ins per 5 minutes per IP: the "account locked" state in the UI. */
const loginLimiter = rateLimit({
  windowMs: 5 * 60_000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      error: { code: 'LOCKED', message: 'Too many wrong attempts. For your safety, sign-in is paused for 5 minutes. Your plans are safe.' },
    }),
});

const signupLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

/** First launch: everyone gets a guest account so login stays optional (Phase 2 sitemap). */
authRouter.post('/guest', (_req, res) => {
  const user = createGuest();
  res.status(201).json({ token: issueToken(user), user: publicUser(user) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user!) });
});

/** Sign up upgrades the current guest account, so plans made before signing up are kept. */
authRouter.post('/signup', signupLimiter, requireAuth, (req, res) => {
  const body = validate(signupSchema, req.body);
  const me = req.user!;
  if (!me.is_guest) throw new ApiError(409, 'ALREADY_ACCOUNT', 'You are already signed in. Sign out first to create another account.');
  const taken = db.prepare(`SELECT 1 FROM users WHERE email = ?`).get(body.email);
  if (taken)
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Sign in instead.', {
      email: 'An account with this email already exists. Sign in instead.',
    });
  const hash = bcrypt.hashSync(body.password, 11);
  db.prepare(`UPDATE users SET name = ?, email = ?, password_hash = ?, is_guest = 0, token_version = token_version + 1 WHERE id = ?`).run(
    body.name,
    body.email,
    hash,
    me.id,
  );
  const user = getUser(me.id)!;
  res.status(201).json({ token: issueToken(user), user: publicUser(user) });
});

authRouter.post('/login', loginLimiter, optionalAuth, (req, res) => {
  const body = validate(loginSchema, req.body);
  const user = db.prepare(`SELECT * FROM users WHERE email = ? AND is_guest = 0`).get(body.email) as unknown as UserRow | undefined;
  if (!user || !user.password_hash || !bcrypt.compareSync(body.password, user.password_hash)) {
    throw new ApiError(401, 'WRONG_DETAILS', 'Email or password is wrong. Check both and try again.', {
      password: 'Email or password is wrong. Check both and try again.',
    });
  }
  let moved = 0;
  const guest = req.user;
  if (guest && guest.is_guest && guest.id !== user.id && body.mergeGuestPlans) {
    moved = Number(db.prepare(`UPDATE plans SET user_id = ? WHERE user_id = ?`).run(user.id, guest.id).changes);
  }
  res.json({ token: issueToken(user), user: publicUser(user), movedPlans: moved });
});

/** Sign out invalidates every token for the account (token_version bump). The client then starts a fresh guest session. */
authRouter.post('/logout', requireAuth, (req, res) => {
  if (!req.user!.is_guest) db.prepare(`UPDATE users SET token_version = token_version + 1 WHERE id = ?`).run(req.user!.id);
  res.json({ ok: true });
});

authRouter.patch('/profile', requireAuth, (req, res) => {
  const body = validate(profileSchema, req.body);
  db.prepare(`UPDATE users SET name = ? WHERE id = ?`).run(body.name, req.user!.id);
  res.json({ user: publicUser(getUser(req.user!.id)!) });
});
