import { config } from '../config.js';
import { db, now, parse } from '../db.js';
import { ApiError } from '../http.js';
import { project } from '../finance/model.js';
import { AGENT_NAMES, getStages, logActivity, setStage, touch, type PlanRow } from '../store.js';
import type { AgentId, Assumptions, BusinessOutput, Disagreement, FinanceOutput, Idea, MarketOutput } from '../types.js';
import * as real from './agents.js';
import * as mock from './mock.js';
import { AgentError } from './gemini.js';

/**
 * The fixed CoFound workflow:
 *   Market Research → [Gate 1: founder approves] → Business Plan → [Gate 2: founder approves]
 *   → Financial Projections → Project Manager (disagreement check, report assembly).
 * Gates are enforced here, on the server, so no client can skip them (FR-07, FR-09).
 */

const running = new Set<string>();
const impl = () => (config.aiMode === 'gemini' ? real : null);

function planRow(planId: string) {
  const row = db.prepare(`SELECT * FROM plans WHERE id = ?`).get(planId) as unknown as PlanRow | undefined;
  if (!row) throw new Error('plan no longer exists');
  return row;
}

function friendly(err: unknown) {
  if (err instanceof AgentError) return err.message;
  if (err instanceof Error && /reach the AI service/.test(err.message)) return err.message;
  return 'The agent could not finish this step. Your approved work is safe. Try again.';
}

function progressFor(planId: string, agent: AgentId) {
  return (step: number, total: number, message: string) => {
    setStage(planId, agent, { progress_step: step, progress_total: total, activity: `${message} (${step} of ${total} steps)` });
  };
}

async function run(planId: string, agent: AgentId, fn: () => Promise<void>) {
  const key = `${planId}:${agent}`;
  if (running.has(key)) return;
  running.add(key);
  setStage(planId, agent, { status: 'working', error: null, progress_step: 0, progress_total: 0, activity: 'Starting…' });
  db.prepare(`UPDATE stages SET run_count = run_count + 1 WHERE plan_id = ? AND agent = ?`).run(planId, agent);
  logActivity(planId, agent, `${AGENT_NAMES[agent]} started`);
  try {
    await fn();
  } catch (err) {
    const message = friendly(err);
    console.warn(`[pipeline] ${agent} failed for a plan: ${err instanceof Error ? err.message.slice(0, 200) : 'unknown'}`);
    try {
      setStage(planId, agent, { status: 'error', error: message, activity: 'Stopped' });
      logActivity(planId, agent, `${AGENT_NAMES[agent]} stopped: ${message}`);
    } catch {
      /* plan was deleted while the agent worked: nothing left to update */
    }
  } finally {
    running.delete(key);
  }
}

function stageOutput<T>(planId: string, agent: AgentId): T {
  const st = getStages(planId)[agent];
  const out = parse<T | null>(st?.output_json, null);
  if (!out) throw new Error(`missing ${agent} output`);
  return out;
}

export function startMarket(planId: string, note: string | null = null) {
  const idea = parse<Idea>(planRow(planId).idea_json, {} as Idea);
  void run(planId, 'market', async () => {
    const p = progressFor(planId, 'market');
    const out = impl() ? await real.runMarket(idea, note, p) : await mock.mockMarket(idea, note, p);
    setStage(planId, 'market', { status: 'awaiting_approval', output_json: JSON.stringify(out), activity: 'Waiting for your approval' });
    logActivity(planId, 'market', `Market Research Agent finished: ${out.competitors.length} competitors and ${out.segments.length} customer groups found`);
    logActivity(planId, 'pm', 'Project Manager Agent: market research is ready for your review');
  });
}

function startBusiness(planId: string, revision: string | null = null) {
  const idea = parse<Idea>(planRow(planId).idea_json, {} as Idea);
  const stages = getStages(planId);
  const approvalNote = stages.market?.approval_note ?? null;
  void run(planId, 'business', async () => {
    const market = stageOutput<MarketOutput>(planId, 'market');
    const p = progressFor(planId, 'business');
    const out = impl()
      ? await real.runBusiness(idea, market, approvalNote, revision, p)
      : await mock.mockBusiness(idea, market, approvalNote, revision, p);
    setStage(planId, 'business', { status: 'awaiting_approval', output_json: JSON.stringify(out), activity: 'Waiting for your approval' });
    logActivity(planId, 'business', `Business Plan Agent finished: ${out.offerings.length} priced offerings`);
    logActivity(planId, 'pm', 'Project Manager Agent: the business plan is ready for your review');
  });
}

function startFinance(planId: string, revision: string | null = null) {
  const idea = parse<Idea>(planRow(planId).idea_json, {} as Idea);
  const approvalNote = getStages(planId).business?.approval_note ?? null;
  void run(planId, 'finance', async () => {
    const market = stageOutput<MarketOutput>(planId, 'market');
    const business = stageOutput<BusinessOutput>(planId, 'business');
    const p = progressFor(planId, 'finance');
    const { output, assumptions } = impl()
      ? await real.runFinance(idea, market, business, approvalNote, revision, p)
      : await mock.mockFinance(idea, market, business, approvalNote, revision, p);
    const a = JSON.stringify(assumptions);
    db.prepare(`UPDATE plans SET assumptions_json = ?, assumptions_orig = ? WHERE id = ?`).run(a, a, planId);
    setStage(planId, 'finance', { status: 'complete', output_json: JSON.stringify(output), activity: 'Complete' });
    const proj = project(assumptions);
    logActivity(
      planId,
      'finance',
      `Financial Projections Agent finished: break-even ${proj.breakEvenMonth ? `in month ${proj.breakEvenMonth}` : 'not within 12 months'}`,
    );
    startPm(planId);
  });
}

/** PM agent: compare the agents' numbers, raise disagreements, then assemble the report. */
function startPm(planId: string) {
  void run(planId, 'pm', async () => {
    progressFor(planId, 'pm')(1, 2, 'Checking that the agents’ numbers agree');
    const business = stageOutput<BusinessOutput>(planId, 'business');
    const finance = stageOutput<FinanceOutput>(planId, 'finance');
    const row = planRow(planId);
    const existing = parse<Disagreement[]>(row.disagreements_json, []);
    const main = business.offerings[0];
    const diff = Math.abs(finance.recommendedPrice - main.pricePKR) / Math.max(1, main.pricePKR);
    if (diff >= 0.1 && !existing.some((d) => d.field === 'pricePerUnit')) {
      const unit = main.unit.replace(/^per\s+/i, '');
      const businessClaim = business.claims.find((c) => /pric/i.test(c.heading) && c.sourceId);
      const d: Disagreement = {
        id: `d_${Date.now().toString(36)}`,
        topic: `Price of one ${unit}`,
        field: 'pricePerUnit',
        positions: [
          {
            agent: 'business',
            value: main.pricePKR,
            reason: businessClaim?.reason ?? 'Matches what competitors charge.',
            sourceId: businessClaim?.sourceId ?? null,
          },
          { agent: 'finance', value: finance.recommendedPrice, reason: finance.recommendedPriceReason || 'Covers costs sooner.', sourceId: null },
        ],
        status: 'open',
      };
      db.prepare(`UPDATE plans SET disagreements_json = ? WHERE id = ?`).run(JSON.stringify([...existing, d]), planId);
      setStage(planId, 'pm', { status: 'awaiting_approval', activity: 'Waiting for you to settle a disagreement', progress_step: 1, progress_total: 2 });
      logActivity(planId, 'pm', `Project Manager Agent found a disagreement: ${d.topic}`);
      return;
    }
    await assemble(planId);
  });
}

async function assemble(planId: string) {
  progressFor(planId, 'pm')(2, 2, 'Assembling your report');
  const row = planRow(planId);
  const idea = parse<Idea>(row.idea_json, {} as Idea);
  const assumptions = parse<Assumptions>(row.assumptions_json, {} as Assumptions);
  const market = stageOutput<MarketOutput>(planId, 'market');
  const business = stageOutput<BusinessOutput>(planId, 'business');
  const finance = stageOutput<FinanceOutput>(planId, 'finance');
  const proj = project(assumptions);
  const out = impl()
    ? await real.runPmSummary(idea, market, business, finance, proj, assumptions)
    : await mock.mockPm(idea, market, business, finance, proj, assumptions);
  setStage(planId, 'pm', { status: 'complete', output_json: JSON.stringify(out), activity: 'Report ready' });
  logActivity(planId, 'pm', 'Project Manager Agent assembled your report');
}

/** After a disagreement is settled or assumptions change on a finished plan, refresh the summary. */
export function reassemble(planId: string) {
  void run(planId, 'pm', () => assemble(planId));
}

/* ------------------------------ founder actions ------------------------------ */

export function approve(planId: string, agent: AgentId, note: string) {
  if (agent !== 'market' && agent !== 'business')
    throw new ApiError(400, 'NO_GATE', 'Only market research and the business plan need your approval.');
  const st = getStages(planId)[agent];
  if (st?.status !== 'awaiting_approval')
    throw new ApiError(409, 'NOT_WAITING', 'This stage is not waiting for approval. Refresh to see its current state.');
  setStage(planId, agent, { status: 'complete', approved_at: now(), approval_note: note || null, activity: 'Approved' });
  logActivity(planId, agent, `You approved the ${agent === 'market' ? 'market research' : 'business plan'}`);
  if (agent === 'market') startBusiness(planId);
  else startFinance(planId);
}

export function requestRevision(planId: string, agent: AgentId, note: string) {
  const st = getStages(planId)[agent];
  if (agent !== 'market' && agent !== 'business')
    throw new ApiError(400, 'NO_GATE', 'You can request a revision of market research or the business plan.');
  if (st?.status !== 'awaiting_approval')
    throw new ApiError(409, 'NOT_WAITING', 'You can only ask for a revision while the stage is waiting for your approval.');
  setStage(planId, agent, { revision_note: note });
  logActivity(planId, agent, `You asked for a revision: “${note.slice(0, 80)}”`);
  if (agent === 'market') startMarket(planId, note);
  else startBusiness(planId, note);
}

export function retry(planId: string, agent: AgentId) {
  const st = getStages(planId)[agent];
  if (st?.status !== 'error') throw new ApiError(409, 'NOT_FAILED', 'This agent has not stopped, so there is nothing to retry.');
  const note = st.revision_note;
  if (agent === 'market') startMarket(planId, note ?? null);
  else if (agent === 'business') startBusiness(planId, note ?? null);
  else if (agent === 'finance') startFinance(planId);
  else startPm(planId);
}

export function begin(planId: string) {
  db.prepare(`UPDATE plans SET consent_at = ? WHERE id = ?`).run(now(), planId);
  for (const a of ['market', 'business', 'finance', 'pm'] as AgentId[]) setStage(planId, a, { status: 'not_started' });
  logActivity(planId, 'pm', 'Plan started. The Project Manager Agent assigned all three working agents.');
  touch(planId);
  startMarket(planId);
}
