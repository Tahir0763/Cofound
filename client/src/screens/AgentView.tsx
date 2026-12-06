import { Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Scale, SlidersHorizontal } from 'lucide-react';
import { Banner, ButtonLink, ConfidenceTag, EmptyState, PageHead, SourceBadge, StageChip, DemoChip } from '../ui/components';
import { AGENTS, WAITS_FOR, agentById } from '../lib/agents';
import { pkr } from '../lib/format';
import type { AgentId, Claim, Plan, Source } from '../lib/types';
import { usePlanCtx } from './PlanLayout';

export function ClaimList({ claims, sources, plan, from }: { claims: Claim[]; sources: Source[]; plan: Plan; from: string }) {
  return (
    <div>
      {claims.map((c) => (
        <div key={c.id} className={`claim ${c.confidence === 'Low' ? 'low' : ''} ${c.flagged ? 'flagged' : ''}`}>
          <p className="claim-head">{c.heading}</p>
          <p className="claim-text">
            {c.text} <SourceBadge claim={c} sources={sources} to={`/plans/${plan.id}/sources/${c.id}?from=${from}`} />
          </p>
          <p className="claim-meta">
            Confidence: <ConfidenceTag level={c.confidence} reason={c.reason} />
          </p>
          {c.confidence === 'Low' && (
            <p className="claim-meta" style={{ color: 'var(--c-warning)', fontWeight: 600 }}>
              Low confidence — check this before approving.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/** S-08 Agent Office View: one teammate's work in a readable panel. */
export default function AgentView() {
  const { plan } = usePlanCtx();
  const { agent } = useParams();
  if (!AGENTS.some((a) => a.id === agent)) return <Navigate to={`/plans/${plan.id}/floor`} replace />;
  const id = agent as AgentId;
  const meta = agentById(id);
  const st = plan.stages[id];
  const m = plan.stages.market.output;
  const sources = m?.sources ?? [];
  const out = st.output as { steps?: string[]; overall?: { level: 'High' | 'Moderate' | 'Low'; reason: string }; demo?: boolean } | null;

  return (
    <>
      <PageHead
        back={{ to: `/plans/${plan.id}/floor`, label: 'Back to Team Floor' }}
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Team Floor', to: `/plans/${plan.id}/floor` }, { label: meta.name }]}
        title={meta.name}
        actions={
          st.status === 'awaiting_approval' ? (
            <ButtonLink to={`/plans/${plan.id}/review`} size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Review and Approve
            </ButtonLink>
          ) : id === 'pm' && plan.disagreements.some((d) => d.status === 'open') ? (
            <ButtonLink to={`/plans/${plan.id}/assumptions`} icon={<Scale aria-hidden="true" />}>
              Fix disagreement
            </ButtonLink>
          ) : undefined
        }
        aside={
          <span className="row">
            <span className={`agent-dot lg agent-${id}`}>
              <meta.Icon aria-hidden="true" />
            </span>
            <span className="stack-sm" style={{ gap: 4 }}>
              <StageChip status={st.status} />
              <span className="small muted">{meta.role}</span>
            </span>
          </span>
        }
      />

      {st.status === 'error' && (
        <div style={{ marginBottom: 20 }}>
          <Banner tone="error" title="This agent stopped. Your approved work is safe." actions={<ButtonLink size="sm" to={`/plans/${plan.id}/floor`}>Go to Team Floor to retry</ButtonLink>}>
            {st.error}
          </Banner>
        </div>
      )}

      <div className="grid-main-side">
        <section className="card card-pad" aria-labelledby="found-h" style={{ padding: 28 }}>
          <div className="card-head">
            <h2 id="found-h">{id === 'pm' ? 'What I checked' : 'What I found'}</h2>
            {out?.demo && <DemoChip />}
          </div>

          {st.status === 'working' ? (
            <div className="stack">
              <p className="loading-line" role="status">
                <span className="spinner" style={{ color: meta.color }} aria-hidden="true" />
                {st.activity ?? 'Working…'}
              </p>
              <div className={`progress ${st.progress.total ? '' : 'progress-indeterminate'}`} aria-hidden="true">
                <span style={{ width: st.progress.total ? `${(st.progress.step / st.progress.total) * 100}%` : undefined, background: meta.color }} />
              </div>
              <p className="small muted">You can leave this page. The work continues and is saved.</p>
            </div>
          ) : !st.output && id !== 'pm' ? (
            <EmptyState icon={<Clock />} title="Not started yet">
              {WAITS_FOR[id]}
            </EmptyState>
          ) : (
            <>
              {id === 'market' && m && (
                <>
                  <div className="result-block">
                    <p style={{ lineHeight: 1.65 }}>{m.summary}</p>
                  </div>
                  <div className="result-block">
                    <h3 style={{ marginBottom: 10 }}>Competitors</h3>
                    <table className="table table-compact">
                      <thead>
                        <tr>
                          <th scope="col">Name</th>
                          <th scope="col">What they offer</th>
                          <th scope="col">Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.competitors.map((c, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600 }}>{c.name}</td>
                            <td>{c.offering}</td>
                            <td className="num">{c.priceText}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="result-block">
                    <h3 style={{ marginBottom: 6 }}>Claims</h3>
                    <ClaimList claims={m.claims} sources={sources} plan={plan} from="agent" />
                  </div>
                </>
              )}
              {id === 'business' && plan.stages.business.output && (() => {
                const b = plan.stages.business.output!;
                return (
                  <>
                    <div className="result-block">
                      <h3 style={{ marginBottom: 6 }}>Value proposition</h3>
                      <p style={{ lineHeight: 1.65 }}>{b.valueProposition}</p>
                    </div>
                    <div className="result-block">
                      <h3 style={{ marginBottom: 10 }}>Priced offerings</h3>
                      <div className="offer-grid">
                        {b.offerings.map((o, i) => (
                          <div key={i} className="offer">
                            <span className="small muted" style={{ fontWeight: 600 }}>{i === 0 ? 'Main offering' : `Offering ${i + 1}`}</span>
                            <b>{o.name}</b>
                            <span className="price">{pkr(o.pricePKR)}</span>
                            <span className="small muted">{o.unit} · {o.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="result-block">
                      <h3 style={{ marginBottom: 6 }}>Go-to-market: first three months</h3>
                      <ol className="steps-list">
                        {b.goToMarket.map((g, i) => (
                          <li key={i}>
                            <b>{g.step}:</b> {g.detail}
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="result-block">
                      <ClaimList claims={b.claims} sources={sources} plan={plan} from="agent" />
                    </div>
                  </>
                );
              })()}
              {id === 'finance' && plan.stages.finance.output && plan.projection && plan.assumptions && (
                <>
                  <div className="result-block">
                    <p style={{ lineHeight: 1.65 }}>{plan.stages.finance.output.summary}</p>
                  </div>
                  <div className="result-block grid-3">
                    <div className="kpi">
                      <span className="label">Break-even</span>
                      <span className="value">{plan.projection.breakEvenMonth ? `Month ${plan.projection.breakEvenMonth}` : 'Not in 12 months'}</span>
                    </div>
                    <div className="kpi">
                      <span className="label">Funding needed</span>
                      <span className="value">{pkr(plan.projection.peakFundingNeed)}</span>
                    </div>
                    <div className="kpi">
                      <span className="label">Suggested price</span>
                      <span className="value">{pkr(plan.stages.finance.output.recommendedPrice)}</span>
                    </div>
                  </div>
                  <div className="result-block">
                    <ClaimList claims={plan.stages.finance.output.claims} sources={sources} plan={plan} from="agent" />
                  </div>
                  <div className="result-block">
                    <ButtonLink to={`/plans/${plan.id}/assumptions`} variant="secondary" icon={<SlidersHorizontal aria-hidden="true" />}>
                      Change the numbers
                    </ButtonLink>
                  </div>
                </>
              )}
              {id === 'pm' && (
                <div className="stack">
                  {plan.disagreements.length === 0 && st.status !== 'complete' && <p className="muted">No disagreements found so far. I check again after each stage.</p>}
                  {plan.disagreements.map((d) => (
                    <Banner key={d.id} tone={d.status === 'open' ? 'warning' : 'success'} icon={<Scale aria-hidden="true" />} title={`${d.topic}: ${d.status === 'open' ? 'waiting for your decision' : `settled at ${pkr(d.resolvedValue ?? 0)}`}`}>
                      Business Plan Agent: {pkr(d.positions[0].value)} · Financial Projections Agent: {pkr(d.positions[1].value)}
                    </Banner>
                  ))}
                  {plan.stages.pm.output && <p style={{ lineHeight: 1.65 }}>{plan.stages.pm.output.executiveSummary}</p>}
                </div>
              )}
            </>
          )}
        </section>

        <aside className="sticky-side">
          {out?.steps && (
            <section className="card card-quiet card-pad stack-sm">
              <h2 style={{ fontSize: 17 }}>What I did</h2>
              <ol className="steps-list">
                {out.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </section>
          )}
          {out?.overall && (
            <section className="card card-pad stack-sm">
              <h2 style={{ fontSize: 17 }}>Confidence</h2>
              <p className="small">
                <ConfidenceTag level={out.overall.level} reason={out.overall.reason} />
              </p>
              <p className="micro muted">Confidence shows how much evidence supports these findings. Low means: check before you rely on it.</p>
            </section>
          )}
          {id === 'market' && sources.length > 0 && (
            <section className="card card-pad stack-sm">
              <h2 style={{ fontSize: 17 }}>Sources ({sources.length})</h2>
              <ul className="steps-list" style={{ paddingLeft: 18 }}>
                {sources.map((s) => (
                  <li key={s.id} className="small">
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!out && <p className="small muted">{meta.does}</p>}
        </aside>
      </div>
    </>
  );
}
