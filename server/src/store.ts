import { db, now, parse } from './db.js';
import { ApiError } from './http.js';
import { project } from './finance/model.js';
import type {
  AgentId,
  Assumptions,
  BusinessOutput,
  Disagreement,
  FinanceOutput,
  Idea,
  MarketOutput,
  PlanStatus,
  PmOutput,
  StageStatus,
} from './types.js';

export const AGENTS: AgentId[] = ['market', 'business', 'finance', 'pm'];

export const AGENT_NAMES: Record<AgentId, string> = {
  market: 'Market Research Agent',
  business: 'Business Plan Agent',
  finance: 'Financial Projections Agent',
  pm: 'Project Manager Agent',
};

export interface PlanRow {
  id: string;
  user_id: string;
  title: string;
  idea_json: string;
  consent_at: string | null;
  assumptions_json: string | null;
  assumptions_orig: string | null;
  disagreements_json: string;
  report_edits_json: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface StageRow {
  plan_id: string;
  agent: AgentId;
  status: StageStatus;
  output_json: string | null;
  activity: string | null;
  progress_step: number;
  progress_total: number;
  error: string | null;
  revision_note: string | null;
  approval_note: string | null;
  approved_at: string | null;
  run_count: number;
  updated_at: string;
}

export function titleFrom(idea: string) {
  const clean = idea.trim().replace(/^(an?|the)\s+/i, '').replace(/[.!?].*$/s, '');
  const list = clean.split(/\s+/).slice(0, 7);
  // Don't end a title on a dangling small word ("…lunch to").
  while (list.length > 2 && /^(to|for|of|and|the|a|an|in|on|with|at|by|from|that|who|which)$/i.test(list[list.length - 1])) list.pop();
  const words = list.join(' ');
  const t = words.length > 56 ? words.slice(0, 55) + '…' : words;
  return t ? t[0].toUpperCase() + t.slice(1) : 'Untitled plan';
}

export function getPlanRow(userId: string, id: string): PlanRow {
  const row = db.prepare(`SELECT * FROM plans WHERE id = ? AND user_id = ? AND deleted_at IS NULL`).get(id, userId) as unknown as PlanRow | undefined;
  if (!row) throw new ApiError(404, 'PLAN_NOT_FOUND', 'We could not find this plan. It may have been deleted. Go back to My Plans.');
  return row;
}

export function getStages(planId: string): Record<AgentId, StageRow | undefined> {
  const rows = db.prepare(`SELECT * FROM stages WHERE plan_id = ?`).all(planId) as unknown as StageRow[];
  const out = {} as Record<AgentId, StageRow | undefined>;
  for (const a of AGENTS) out[a] = rows.find((r) => r.agent === a);
  return out;
}

const planExists = (planId: string) => !!db.prepare(`SELECT 1 FROM plans WHERE id = ?`).get(planId);

/** Agents run in the background, so the plan may be deleted mid-run: writes to a missing plan are ignored. */
export function setStage(planId: string, agent: AgentId, patch: Partial<Omit<StageRow, 'plan_id' | 'agent'>>) {
  if (!planExists(planId)) return;
  const exists = db.prepare(`SELECT 1 FROM stages WHERE plan_id = ? AND agent = ?`).get(planId, agent);
  if (!exists) db.prepare(`INSERT INTO stages (plan_id, agent, updated_at) VALUES (?, ?, ?)`).run(planId, agent, now());
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (keys.length) {
    const sets = keys.map((k) => `${k} = ?`).join(', ');
    db.prepare(`UPDATE stages SET ${sets}, updated_at = ? WHERE plan_id = ? AND agent = ?`).run(
      ...keys.map((k) => (patch[k] ?? null) as string | number | null),
      now(),
      planId,
      agent,
    );
  }
  touch(planId);
}

export function touch(planId: string) {
  db.prepare(`UPDATE plans SET updated_at = ? WHERE id = ?`).run(now(), planId);
}

export function logActivity(planId: string, agent: AgentId, message: string) {
  if (!planExists(planId)) return;
  db.prepare(`INSERT INTO activity (plan_id, agent, message, created_at) VALUES (?, ?, ?, ?)`).run(planId, agent, message, now());
}

export function planStatus(row: PlanRow, stages: Record<AgentId, StageRow | undefined>): PlanStatus {
  if (!row.consent_at) return 'draft';
  const s = (a: AgentId) => stages[a]?.status ?? 'not_started';
  if (AGENTS.some((a) => s(a) === 'error')) return 'error';
  if (s('market') === 'awaiting_approval' || s('business') === 'awaiting_approval') return 'awaiting_approval';
  const disagreements = parse<Disagreement[]>(row.disagreements_json, []);
  if (disagreements.some((d) => d.status === 'open')) return 'needs_decision';
  if (s('pm') === 'complete') return 'complete';
  return 'working';
}

/** "Step 1 of 3: Market research" — the same stage line on Home, Team Floor and the stepper. */
export function stageLabel(status: PlanStatus, stages: Record<AgentId, StageRow | undefined>) {
  const s = (a: AgentId) => stages[a]?.status ?? 'not_started';
  if (status === 'draft') return 'New Plan (draft)';
  if (status === 'complete') return 'Report ready';
  if (status === 'needs_decision') return 'Step 3 of 3: Settle a disagreement';
  if (s('market') !== 'complete') return 'Step 1 of 3: Market research';
  if (s('business') !== 'complete') return 'Step 2 of 3: Business plan';
  return 'Step 3 of 3: Financial projections';
}

export function serializePlan(row: PlanRow, opts: { full: boolean }) {
  const stages = getStages(row.id);
  const status = planStatus(row, stages);
  const idea = parse<Idea>(row.idea_json, { idea: '', customers: '', city: '' });
  const pending = (['market', 'business'] as const).find((a) => stages[a]?.status === 'awaiting_approval') ?? null;
  const base = {
    id: row.id,
    title: row.title,
    status,
    stageLabel: stageLabel(status, stages),
    pendingApproval: pending,
    city: idea.city,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (!opts.full) return base;

  const assumptions = parse<Assumptions | null>(row.assumptions_json, null);
  const stageDto = (a: AgentId) => {
    const st = stages[a];
    return {
      status: st?.status ?? 'not_started',
      activity: st?.activity ?? null,
      progress: { step: st?.progress_step ?? 0, total: st?.progress_total ?? 0 },
      error: st?.error ?? null,
      output: parse<MarketOutput | BusinessOutput | FinanceOutput | PmOutput | null>(st?.output_json, null),
      approvedAt: st?.approved_at ?? null,
      approvalNote: st?.approval_note ?? null,
      revisionNote: st?.revision_note ?? null,
      runCount: st?.run_count ?? 0,
      updatedAt: st?.updated_at ?? null,
    };
  };
  const activity = db
    .prepare(`SELECT agent, message, created_at AS at FROM activity WHERE plan_id = ? ORDER BY id DESC LIMIT 14`)
    .all(row.id);

  return {
    ...base,
    idea,
    consentAt: row.consent_at,
    stages: { market: stageDto('market'), business: stageDto('business'), finance: stageDto('finance'), pm: stageDto('pm') },
    activity,
    assumptions,
    assumptionsOriginal: parse<Assumptions | null>(row.assumptions_orig, null),
    projection: assumptions ? project(assumptions) : null,
    disagreements: parse<Disagreement[]>(row.disagreements_json, []),
    reportEdits: parse<Record<string, string>>(row.report_edits_json, {}),
  };
}

export type PlanDto = ReturnType<typeof serializePlan> & { idea: Idea };
