import bcrypt from 'bcryptjs';
import { db, now, parse } from './db.js';
import { newId } from './auth.js';
import { getStages, titleFrom } from './store.js';
import * as pipeline from './agents/pipeline.js';
import type { Assumptions, Disagreement } from './types.js';

/**
 * Demo account for graders and the demo video (SEED_DEMO=true).
 *   Email: demo@cofound.app   Password: Demo2026
 * Creates three plans: one complete (report ready), one waiting at approval 1, one draft.
 */
export const DEMO = { email: 'demo@cofound.app', password: 'Demo2026', name: 'Demo Founder' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function makePlan(userId: string, idea: object, title: string) {
  const id = newId('pln');
  const t = now();
  db.prepare(`INSERT INTO plans (id, user_id, title, idea_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`).run(id, userId, title, JSON.stringify(idea), t, t);
  return id;
}

async function waitFor(planId: string, pred: () => boolean, ms = 180_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (pred()) return true;
    await sleep(400);
  }
  return false;
}

export async function seedDemo() {
  if (db.prepare(`SELECT 1 FROM users WHERE email = ?`).get(DEMO.email)) return;
  const userId = newId('usr');
  db.prepare(`INSERT INTO users (id, name, email, password_hash, is_guest, created_at) VALUES (?, ?, ?, ?, 0, ?)`).run(
    userId,
    DEMO.name,
    DEMO.email,
    bcrypt.hashSync(DEMO.password, 11),
    now(),
  );
  db.prepare(`INSERT INTO settings (user_id, onboarding_done) VALUES (?, 1)`).run(userId);

  makePlan(userId, { idea: 'Weekend baking classes for teenagers', customers: 'Teenagers and their parents', city: 'Lahore', area: '', priceUnit: '' }, 'Weekend Baking Classes');

  const bakery = makePlan(
    userId,
    { idea: 'Home bakery that takes custom cake orders online for birthdays and family events', customers: 'Working women aged 25–40 who order cakes for family events', city: 'Lahore', area: 'Gulberg and DHA', budget: 350000, price: 2400, priceUnit: 'per 1 kg cake' },
    'Home Bakery Online Orders',
  );
  pipeline.begin(bakery);

  const tiffin = makePlan(
    userId,
    { idea: 'A tiffin service that delivers home-cooked lunch to university students in Faisalabad', customers: 'University students and hostel residents near campus', city: 'Faisalabad', area: 'near GCUF', budget: 150000, price: 250, priceUnit: 'per lunch box' },
    titleFrom('Student Tiffin Service'),
  );
  pipeline.begin(tiffin);
  const st = (a: 'market' | 'business' | 'pm') => getStages(tiffin)[a]?.status;
  if (!(await waitFor(tiffin, () => st('market') === 'awaiting_approval'))) return;
  pipeline.approve(tiffin, 'market', 'Focus on hostels near GCUF');
  if (!(await waitFor(tiffin, () => st('business') === 'awaiting_approval'))) return;
  pipeline.approve(tiffin, 'business', '');
  await waitFor(tiffin, () => st('pm') === 'awaiting_approval' || st('pm') === 'complete');
  const row = db.prepare(`SELECT assumptions_json, disagreements_json FROM plans WHERE id = ?`).get(tiffin) as { assumptions_json: string; disagreements_json: string };
  const ds = parse<Disagreement[]>(row.disagreements_json, []);
  const open = ds.find((d) => d.status === 'open');
  if (open) {
    const a = parse<Assumptions>(row.assumptions_json, {} as Assumptions);
    const value = open.positions.find((p) => p.agent === 'finance')!.value;
    db.prepare(`UPDATE plans SET assumptions_json = ?, disagreements_json = ? WHERE id = ?`).run(
      JSON.stringify({ ...a, pricePerUnit: value }),
      JSON.stringify(ds.map((d) => (d.id === open.id ? { ...d, status: 'resolved', resolvedValue: value, resolvedBy: 'finance', resolvedAt: now() } : d))),
      tiffin,
    );
    pipeline.reassemble(tiffin);
  }
  console.log(`Demo account ready: ${DEMO.email} / ${DEMO.password}`);
}
