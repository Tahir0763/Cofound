import { Router } from 'express';
import { db, now, parse } from '../db.js';
import { ApiError, validate } from '../http.js';
import { newId, requireAuth } from '../auth.js';
import { affectedSections, project } from '../finance/model.js';
import * as pipeline from '../agents/pipeline.js';
import { getPlanRow, getStages, logActivity, serializePlan, titleFrom, touch, type PlanRow } from '../store.js';
import {
  assumptionsSchema,
  draftSchema,
  ideaSchema,
  noteSchema,
  renameSchema,
  revisionSchema,
  saveAssumptionsSchema,
  sectionEditSchema,
} from '../validation.js';
import type { AgentId, Assumptions, Disagreement } from '../types.js';
import type { ExportPlan } from '../export/content.js';
import { buildPdf } from '../export/pdf.js';
import { buildDocx } from '../export/docx.js';

export const plansRouter = Router();
plansRouter.use(requireAuth);

const AGENT_IDS: AgentId[] = ['market', 'business', 'finance', 'pm'];
function agentParam(v: string): AgentId {
  if (!AGENT_IDS.includes(v as AgentId)) throw new ApiError(404, 'NO_AGENT', 'There is no agent with that name.');
  return v as AgentId;
}

const full = (row: PlanRow) => serializePlan(row, { full: true });

/* ---------------------------------- list ---------------------------------- */

plansRouter.get('/', (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase().slice(0, 80);
  const rows = db
    .prepare(`SELECT * FROM plans WHERE user_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC`)
    .all(req.user!.id) as unknown as PlanRow[];
  let plans = rows.map((r) => ({ ...serializePlan(r, { full: false }), _idea: r.idea_json.toLowerCase() }));
  if (q) {
    plans = plans.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p._idea.includes(q) ||
        p.stageLabel.toLowerCase().includes(q) ||
        p.status.replace('_', ' ').includes(q),
    );
  }
  res.json({ plans: plans.map(({ _idea, ...p }) => p), total: rows.length });
});

/* ------------------------------- create & edit ------------------------------- */

plansRouter.post('/', (req, res) => {
  const draft = validate(draftSchema, req.body);
  const id = newId('pln');
  const t = now();
  db.prepare(
    `INSERT INTO plans (id, user_id, title, idea_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, req.user!.id, titleFrom(draft.idea || 'Untitled plan'), JSON.stringify(draft), t, t);
  res.status(201).json({ plan: full(getPlanRow(req.user!.id, id)) });
});

plansRouter.get('/:id', (req, res) => {
  res.json({ plan: full(getPlanRow(req.user!.id, req.params.id)) });
});

plansRouter.patch('/:id/idea', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  if (row.consent_at) throw new ApiError(409, 'STARTED', 'This plan has started, so the idea is locked. Use the Assumption Editor to change numbers.');
  const draft = validate(draftSchema, req.body);
  const keepTitle = row.title !== titleFrom(parse<{ idea: string }>(row.idea_json, { idea: '' }).idea || 'Untitled plan');
  db.prepare(`UPDATE plans SET idea_json = ?, title = ?, updated_at = ? WHERE id = ?`).run(
    JSON.stringify(draft),
    keepTitle ? row.title : titleFrom(draft.idea || 'Untitled plan'),
    now(),
    row.id,
  );
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

plansRouter.patch('/:id', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const { title } = validate(renameSchema, req.body);
  db.prepare(`UPDATE plans SET title = ?, updated_at = ? WHERE id = ?`).run(title, now(), row.id);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

/** Soft delete so the toast can offer Undo (Golden Rule 6). */
plansRouter.delete('/:id', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  db.prepare(`UPDATE plans SET deleted_at = ? WHERE id = ?`).run(now(), row.id);
  res.json({ ok: true, title: row.title });
});

plansRouter.post('/:id/restore', (req, res) => {
  const r = db.prepare(`UPDATE plans SET deleted_at = NULL WHERE id = ? AND user_id = ?`).run(req.params.id, req.user!.id);
  if (!r.changes) throw new ApiError(404, 'PLAN_NOT_FOUND', 'This plan can no longer be restored.');
  res.json({ ok: true });
});

/* ------------------------------ consent & agents ------------------------------ */

plansRouter.post('/:id/start', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  if (row.consent_at) throw new ApiError(409, 'STARTED', 'Your AI teammates are already working on this plan.');
  if (req.body?.consent !== true)
    throw new ApiError(422, 'NO_CONSENT', 'Nothing was sent. Choose “Allow and Start” to let the AI teammates begin.');
  // The idea must be complete before anything leaves the server (FR-03).
  validate(ideaSchema, parse(row.idea_json, {}));
  pipeline.begin(row.id);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

plansRouter.post('/:id/stages/:agent/approve', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const { note } = validate(noteSchema, req.body ?? {});
  pipeline.approve(row.id, agentParam(req.params.agent), note);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

plansRouter.post('/:id/stages/:agent/revise', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const { note } = validate(revisionSchema, req.body);
  pipeline.requestRevision(row.id, agentParam(req.params.agent), note);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

plansRouter.post('/:id/stages/:agent/retry', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  pipeline.retry(row.id, agentParam(req.params.agent));
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

/** Flag a claim for revision from the Sources and Confidence inspector (UC-04). */
plansRouter.post('/:id/claims/:claimId/flag', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const stages = getStages(row.id);
  for (const agent of ['market', 'business', 'finance'] as AgentId[]) {
    const st = stages[agent];
    const out = parse<{ claims?: { id: string; flagged?: boolean; text: string }[] } | null>(st?.output_json, null);
    const claim = out?.claims?.find((c) => c.id === req.params.claimId);
    if (claim && out) {
      claim.flagged = !claim.flagged;
      db.prepare(`UPDATE stages SET output_json = ? WHERE plan_id = ? AND agent = ?`).run(JSON.stringify(out), row.id, agent);
      logActivity(row.id, agent, claim.flagged ? `You flagged a claim: “${claim.text.slice(0, 60)}…”` : 'You removed a flag from a claim');
      touch(row.id);
      res.json({ plan: full(getPlanRow(req.user!.id, row.id)), flagged: claim.flagged });
      return;
    }
  }
  throw new ApiError(404, 'NO_CLAIM', 'We could not find that claim. It may have changed after a revision.');
});

/* ------------------------------- assumptions ------------------------------- */

function requireAssumptions(row: PlanRow): Assumptions {
  const a = parse<Assumptions | null>(row.assumptions_json, null);
  if (!a) throw new ApiError(409, 'NO_NUMBERS', 'The Financial Projections Agent has not produced numbers yet. Approve the business plan first.');
  return a;
}

/** Preview: what changes if these assumptions are saved. Nothing is stored. */
plansRouter.post('/:id/assumptions/preview', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const before = requireAssumptions(row);
  const after = validate(assumptionsSchema, req.body?.assumptions);
  res.json({ projection: project(after), affected: affectedSections(before, after) });
});

plansRouter.put('/:id/assumptions', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const before = requireAssumptions(row);
  const body = validate(saveAssumptionsSchema, req.body);
  const after = { ...body.assumptions };
  let disagreements = parse<Disagreement[]>(row.disagreements_json, []);

  if (body.resolveDisagreement) {
    const d = disagreements.find((x) => x.id === body.resolveDisagreement!.id);
    if (!d) throw new ApiError(404, 'NO_DISAGREEMENT', 'This disagreement no longer exists. Refresh the page.');
    const choice = body.resolveDisagreement.choice;
    const value = choice === 'founder' ? after.pricePerUnit : d.positions.find((p) => p.agent === choice)?.value;
    if (!value || value <= 0) throw new ApiError(422, 'VALIDATION', 'Enter your own price in PKR, for example 2400.', { pricePerUnit: 'Enter your own price in PKR, for example 2400.' });
    after.pricePerUnit = value;
    disagreements = disagreements.map((x) =>
      x.id === d.id ? { ...x, status: 'resolved' as const, resolvedValue: value, resolvedBy: choice, resolvedAt: now() } : x,
    );
    logActivity(row.id, 'pm', `You settled “${d.topic}”: PKR ${value.toLocaleString('en-PK')}`);
  }

  db.prepare(`UPDATE plans SET assumptions_json = ?, disagreements_json = ?, updated_at = ? WHERE id = ?`).run(
    JSON.stringify(after),
    JSON.stringify(disagreements),
    now(),
    row.id,
  );
  const changed = affectedSections(before, after);
  if (changed.length && !body.resolveDisagreement) logActivity(row.id, 'finance', `You changed assumptions: ${changed.join(', ')} recalculated`);

  // When the last open disagreement is settled (or numbers change on a finished plan), the PM rebuilds the summary.
  const pm = getStages(row.id).pm;
  const open = disagreements.some((d) => d.status === 'open');
  if (!open && pm && (pm.status === 'awaiting_approval' || (pm.status === 'complete' && changed.length))) pipeline.reassemble(row.id);

  res.json({ plan: full(getPlanRow(req.user!.id, row.id)), affected: changed });
});

plansRouter.post('/:id/assumptions/restore', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  requireAssumptions(row);
  db.prepare(`UPDATE plans SET assumptions_json = assumptions_orig, updated_at = ? WHERE id = ?`).run(now(), row.id);
  logActivity(row.id, 'finance', 'You restored the agents’ original numbers');
  const pm = getStages(row.id).pm;
  if (pm?.status === 'complete') pipeline.reassemble(row.id);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

/* ---------------------------------- report ---------------------------------- */

const EDITABLE = ['summary', 'market', 'business', 'finance'] as const;

plansRouter.patch('/:id/report/:section', (req, res) => {
  const row = getPlanRow(req.user!.id, req.params.id);
  const section = req.params.section as (typeof EDITABLE)[number];
  if (!EDITABLE.includes(section)) throw new ApiError(404, 'NO_SECTION', 'This section cannot be edited.');
  const edits = parse<Record<string, string>>(row.report_edits_json, {});
  if (req.body?.restore === true) delete edits[section];
  else edits[section] = validate(sectionEditSchema, req.body).text;
  db.prepare(`UPDATE plans SET report_edits_json = ?, updated_at = ? WHERE id = ?`).run(JSON.stringify(edits), now(), row.id);
  res.json({ plan: full(getPlanRow(req.user!.id, row.id)) });
});

function exportable(row: PlanRow) {
  const plan = full(row);
  if (plan.status !== 'complete') {
    const why =
      plan.status === 'needs_decision'
        ? 'Settle the open disagreement first.'
        : plan.status === 'awaiting_approval'
          ? 'One approval is still waiting.'
          : 'Your AI teammates are still working.';
    throw new ApiError(409, 'NOT_READY', `Your report is not ready to download yet. ${why}`);
  }
  return plan as unknown as ExportPlan & { id: string };
}

const fileName = (title: string, ext: string) =>
  `${title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'CoFound'}-Plan.${ext}`;

plansRouter.get('/:id/export/pdf', async (req, res) => {
  const plan = exportable(getPlanRow(req.user!.id, req.params.id));
  const { buffer, pages } = await buildPdf(plan);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName(plan.title, 'pdf')}"`);
  res.setHeader('X-Page-Count', String(pages));
  res.setHeader('Access-Control-Expose-Headers', 'X-Page-Count, Content-Disposition');
  logActivity(plan.id, 'pm', `You downloaded the report as PDF (${pages} pages)`);
  res.send(buffer);
});

plansRouter.get('/:id/export/docx', async (req, res) => {
  const plan = exportable(getPlanRow(req.user!.id, req.params.id));
  const buffer = await buildDocx(plan);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName(plan.title, 'docx')}"`);
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  logActivity(plan.id, 'pm', 'You downloaded the report as a Word file');
  res.send(buffer);
});
