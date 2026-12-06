import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { validate } from '../http.js';
import { settingsSchema } from '../validation.js';

export const accountRouter = Router();
accountRouter.use(requireAuth);

interface SettingsRow {
  consent_every_plan: number;
  reduced_motion: number;
  notifications: number;
  onboarding_done: number;
}

function read(userId: string) {
  let row = db.prepare(`SELECT * FROM settings WHERE user_id = ?`).get(userId) as unknown as SettingsRow | undefined;
  if (!row) {
    db.prepare(`INSERT INTO settings (user_id) VALUES (?)`).run(userId);
    row = db.prepare(`SELECT * FROM settings WHERE user_id = ?`).get(userId) as unknown as SettingsRow;
  }
  return {
    consentEveryPlan: !!row.consent_every_plan,
    reducedMotion: !!row.reduced_motion,
    notifications: !!row.notifications,
    onboardingDone: !!row.onboarding_done,
  };
}

accountRouter.get('/settings', (req, res) => {
  const counts = db
    .prepare(
      `SELECT COUNT(*) AS plans, SUM(CASE WHEN consent_at IS NULL THEN 1 ELSE 0 END) AS drafts FROM plans WHERE user_id = ? AND deleted_at IS NULL`,
    )
    .get(req.user!.id) as { plans: number; drafts: number | null };
  res.json({ settings: read(req.user!.id), data: { plans: counts.plans, drafts: counts.drafts ?? 0 } });
});

accountRouter.put('/settings', (req, res) => {
  const s = validate(settingsSchema, req.body);
  const current = read(req.user!.id);
  db.prepare(
    `UPDATE settings SET consent_every_plan = ?, reduced_motion = ?, notifications = ?, onboarding_done = ? WHERE user_id = ?`,
  ).run(+s.consentEveryPlan, +s.reducedMotion, +s.notifications, +(s.onboardingDone ?? current.onboardingDone), req.user!.id);
  res.json({ settings: read(req.user!.id) });
});

/** "Delete all my data": removes every plan (and its stages and activity, via cascade). */
accountRouter.delete('/data', (req, res) => {
  const r = db.prepare(`DELETE FROM plans WHERE user_id = ?`).run(req.user!.id);
  res.json({ ok: true, deleted: Number(r.changes) });
});
