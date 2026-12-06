import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Hourglass, RotateCcw, Scale, Coffee } from 'lucide-react';
import { Banner, Button, ButtonLink, PageHead, PlanStepper, StageChip, EmptyState } from '../ui/components';
import { OfficeCanvas, OFFICE_W, OFFICE_H, deskArea } from '../office/OfficeCanvas';
import { AGENTS, WAITS_FOR, agentById } from '../lib/agents';
import { timeOf, plural } from '../lib/format';
import { api, ApiError } from '../lib/api';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import { usePlanCtx } from './PlanLayout';
import type { AgentId, Plan } from '../lib/types';

export function deskLine(plan: Plan, id: AgentId): string {
  const st = plan.stages[id];
  if (st.status === 'error') return st.error ?? 'Stopped. Your approved work is safe.';
  if (st.status === 'working') return st.activity ?? 'Working…';
  if (id === 'market' && st.output) {
    const o = plan.stages.market.output!;
    const line = `Found ${plural(o.competitors.length, 'competitor')} and ${plural(o.segments.length, 'customer group')}`;
    return st.status === 'awaiting_approval' ? `${line} — waiting for your approval` : line;
  }
  if (id === 'business' && st.output) {
    const o = plan.stages.business.output!;
    const line = `${plural(o.offerings.length, 'priced offering')}, main: PKR ${o.offerings[0]?.pricePKR.toLocaleString('en-PK')}`;
    return st.status === 'awaiting_approval' ? `${line} — waiting for your approval` : line;
  }
  if (id === 'finance' && plan.projection) {
    const p = plan.projection;
    return p.breakEvenMonth ? `Break-even in month ${p.breakEvenMonth}` : 'No break-even within 12 months';
  }
  if (id === 'pm') {
    if (plan.disagreements.some((d) => d.status === 'open')) return 'Found a disagreement — your decision is needed';
    if (st.status === 'complete') return 'Report assembled and ready';
    if (st.status === 'not_started') return 'Keeps the order of work. Checks the numbers and builds your report at the end.';
  }
  return WAITS_FOR[id];
}

/** S-07 Team Floor (AI team progress). */
export default function TeamFloor() {
  const { plan, setPlan } = usePlanCtx();
  const { settings } = useSession();
  const nav = useNavigate();
  const toast = useToast();
  const [retrying, setRetrying] = useState<AgentId | null>(null);
  const [hovered, setHovered] = useState<AgentId | null>(null);
  const s = plan.stages;
  const states = { market: s.market.status, business: s.business.status, finance: s.finance.status, pm: s.pm.status };
  const failed = AGENTS.find((a) => s[a.id].status === 'error');
  const open = plan.disagreements.find((d) => d.status === 'open');
  const allIdle = Object.values(states).every((x) => x === 'not_started');

  const retry = async (id: AgentId) => {
    setRetrying(id);
    try {
      const r = await api.post<{ plan: Plan }>(`/plans/${plan.id}/stages/${id}/retry`);
      setPlan(r.plan);
      toast({ tone: 'info', message: `${agentById(id).name} is trying again.` });
    } catch (e) {
      toast({ tone: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t restart the agent. Try again.' });
    } finally {
      setRetrying(null);
    }
  };

  // The one thing to do now.
  let next: { title: string; text: string; action?: { label: string; onClick: () => void; icon?: React.ReactNode }; tone?: 'warning' } = {
    title: 'Nothing to do right now',
    text: 'Your teammates are working. You can close this page — work continues and your plan is saved.',
  };
  if (failed) next = { title: `${failed.name} stopped`, text: 'Your approved work is safe. Try again to continue.', action: { label: 'Try again', onClick: () => retry(failed.id), icon: <RotateCcw aria-hidden="true" /> }, tone: 'warning' };
  else if (plan.pendingApproval)
    next = {
      title: `${plan.pendingApproval === 'market' ? 'Market research' : 'The business plan'} is ready for your review`,
      text: 'Check the findings, then approve to let the next agent start.',
      action: { label: 'Review', onClick: () => nav(`/plans/${plan.id}/review`), icon: <ArrowRight aria-hidden="true" /> },
      tone: 'warning',
    };
  else if (open)
    next = { title: 'Your teammates disagree', text: `${open.topic}: pick one number or type your own.`, action: { label: 'Fix disagreement', onClick: () => nav(`/plans/${plan.id}/assumptions`), icon: <Scale aria-hidden="true" /> }, tone: 'warning' };
  else if (plan.status === 'complete')
    next = { title: 'Your report is ready', text: 'Read it, edit any section, then download it as a PDF or Word file.', action: { label: 'Open report', onClick: () => nav(`/plans/${plan.id}/report`), icon: <FileText aria-hidden="true" /> } };

  return (
    <>
      <PageHead
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Team Floor' }]}
        title="Team Floor"
        sublabel="AI team progress"
        aside={<span className="chip chip-brand" style={{ height: 34, fontSize: 14 }}>{plan.stageLabel}</span>}
      />
      <div className="stack" style={{ gap: 20 }}>
        <PlanStepper {...states} />

        {open && !plan.pendingApproval && (
          <Banner tone="warning" icon={<Scale aria-hidden="true" />} title={`Your teammates disagree: ${open.topic.toLowerCase()}`} actions={<ButtonLink to={`/plans/${plan.id}/assumptions`} size="sm">Fix disagreement</ButtonLink>}>
            The Business Plan Agent suggests PKR {open.positions[0].value.toLocaleString('en-PK')}; the Financial Projections Agent suggests PKR {open.positions[1].value.toLocaleString('en-PK')}. The report waits for your choice.
          </Banner>
        )}
        {failed && (
          <Banner
            tone="error"
            title={`${failed.name} stopped. Your approved work is safe.`}
            actions={
              <Button size="sm" loading={retrying === failed.id} loadingText="Restarting…" onClick={() => retry(failed.id)} icon={<RotateCcw aria-hidden="true" />}>
                Try again
              </Button>
            }
          >
            {s[failed.id].error}
          </Banner>
        )}

        <div className="grid-main-side">
          <section aria-label="Office: four AI teammates at their desks">
            {allIdle ? (
              <div className="card">
                <EmptyState icon={<Coffee />} title="Your teammates haven’t started">
                  They begin as soon as you allow AI on the consent screen.
                </EmptyState>
              </div>
            ) : (
              <>
                <div className="office" style={{ aspectRatio: `${OFFICE_W} / ${OFFICE_H}` }}>
                  <OfficeCanvas states={states} reducedMotion={settings.reducedMotion} hovered={hovered} />
                  {AGENTS.map((a) => {
                    const r = deskArea(a.id);
                    return (
                      <button
                        key={a.id}
                        className="desk-hit"
                        tabIndex={-1}
                        aria-hidden="true"
                        style={{ left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%` }}
                        onMouseEnter={() => setHovered(a.id)}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => nav(`/plans/${plan.id}/agents/${a.id}`)}
                      />
                    );
                  })}
                </div>
                <div className="desk-cards">
                  {AGENTS.map((a) => {
                    const st = s[a.id];
                    return (
                      <button
                        key={a.id}
                        className="desk-card"
                        data-active={hovered === a.id || undefined}
                        onMouseEnter={() => setHovered(a.id)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(a.id)}
                        onBlur={() => setHovered(null)}
                        onClick={() => nav(`/plans/${plan.id}/agents/${a.id}`)}
                        aria-label={`${a.name}: ${st.status === 'working' ? 'working' : st.status.replace('_', ' ')}. ${deskLine(plan, a.id)}. Open desk`}
                      >
                        <span className="name">
                          <span className={`agent-dot agent-${a.id}`} style={{ width: 26, height: 26, borderRadius: 8 }}>
                            <a.Icon aria-hidden="true" style={{ width: 15, height: 15 }} />
                          </span>
                          {a.short}
                        </span>
                        <StageChip status={st.status} label={a.id === 'pm' && st.status === 'not_started' ? 'On watch' : undefined} />
                        {st.status === 'working' && st.progress.total > 0 && (
                          <span className="progress" aria-hidden="true">
                            <span style={{ width: `${(st.progress.step / st.progress.total) * 100}%`, background: a.color }} />
                          </span>
                        )}
                        <span className="line">{deskLine(plan, a.id)}</span>
                        <span className="open" aria-hidden="true">
                          Open desk →
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <p className="small muted" style={{ marginTop: 10 }}>
              Select a teammate or their desk to see what they did. Each card shows status with an icon and words, not colour alone.
            </p>
          </section>

          <aside className="sticky-side">
            <section className={`card card-pad stack-sm ${next.action ? 'card-accent' : ''}`} aria-labelledby="next-h" aria-live="polite">
              <p className="micro muted" style={{ fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Next step
              </p>
              <h2 id="next-h" style={{ fontSize: 18 }} className="row">
                {next.tone === 'warning' && <Hourglass aria-hidden="true" style={{ width: 20, color: 'var(--c-warning)' }} />}
                {next.title}
              </h2>
              <p className="muted small">{next.text}</p>
              {next.action && (
                <Button block onClick={next.action.onClick} icon={next.action.icon} style={{ marginTop: 6 }}>
                  {next.action.label}
                </Button>
              )}
            </section>
            <section className="card card-pad" aria-labelledby="act-h">
              <h2 id="act-h" style={{ fontSize: 17, marginBottom: 6 }}>
                Latest activity
              </h2>
              <ul className="activity" aria-live="polite">
                {plan.activity.slice(0, 7).map((a, i) => (
                  <li key={i}>
                    <time dateTime={a.at}>{timeOf(a.at)}</time>
                    <span>{a.message}</span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
