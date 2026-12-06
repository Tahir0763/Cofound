import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

const file = config.dbPath === ':memory:' ? ':memory:' : path.resolve(config.dbPath);
if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });

export const db = new DatabaseSync(file);

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT,
  email         TEXT UNIQUE,
  password_hash TEXT,
  is_guest      INTEGER NOT NULL DEFAULT 1,
  token_version INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  user_id              TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  consent_every_plan   INTEGER NOT NULL DEFAULT 1,
  reduced_motion       INTEGER NOT NULL DEFAULT 0,
  notifications        INTEGER NOT NULL DEFAULT 0,
  onboarding_done      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS plans (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title                TEXT NOT NULL,
  idea_json            TEXT NOT NULL,
  consent_at           TEXT,
  assumptions_json     TEXT,
  assumptions_orig     TEXT,
  disagreements_json   TEXT NOT NULL DEFAULT '[]',
  report_edits_json    TEXT NOT NULL DEFAULT '{}',
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL,
  deleted_at           TEXT
);
CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id, deleted_at);

CREATE TABLE IF NOT EXISTS stages (
  plan_id        TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  agent          TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'not_started',
  output_json    TEXT,
  activity       TEXT,
  progress_step  INTEGER NOT NULL DEFAULT 0,
  progress_total INTEGER NOT NULL DEFAULT 0,
  error          TEXT,
  revision_note  TEXT,
  approval_note  TEXT,
  approved_at    TEXT,
  run_count      INTEGER NOT NULL DEFAULT 0,
  updated_at     TEXT NOT NULL,
  PRIMARY KEY (plan_id, agent)
);

CREATE TABLE IF NOT EXISTS activity (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id    TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  agent      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_plan ON activity(plan_id, id);
`);

/** Any agent still "working" when the server starts was interrupted. Mark it so the user can retry. */
db.prepare(
  `UPDATE stages SET status='error', error='The server restarted while this agent was working. Your approved work is safe.' WHERE status='working'`,
).run();

export const now = () => new Date().toISOString();

export function parse<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

export type Row = Record<string, unknown>;
