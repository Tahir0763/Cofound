import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarClock, FileDown, FileText, Pencil, RotateCcw, Wallet, Tag, Hourglass, Lock, CircleCheck, SlidersHorizontal } from 'lucide-react';
import { Banner, Button, ButtonLink, EmptyState, PageHead, DemoChip } from '../ui/components';
import { ProfitChart } from '../ui/ProfitChart';
import { api, ApiError } from '../lib/api';
import { pkr } from '../lib/format';
import { useToast } from '../state/toast';
import { useSaveState } from '../layout/AppShell';
import { usePlanCtx } from './PlanLayout';
import { ClaimList } from './AgentView';
import type { Plan } from '../lib/types';

const SECTIONS = [
  { id: 'summary', label: '1 Summary' },
  { id: 'market', label: '2 Market research' },
  { id: 'business', label: '3 Business plan and pricing' },
  { id: 'finance', label: '4 Twelve-month costs (PKR)' },
  { id: 'breakeven', label: '5 Break-even and funding' },
  { id: 'sources', label: '6 Sources' },
];

function Editable({ plan, section, original, onSaved }: { plan: Plan; section: string; original: string; onSaved: (p: Plan) => void }) {
  const edited = plan.reportEdits[section];
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(edited ?? original);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const setSave = useSaveState();
  const toast = useToast();

  const save = async (restore = false) => {
    if (!restore && !text.trim()) {
      setErr('A section can’t be empty. Use Restore original to bring back the agents’ text.');
      return;
    }
    setBusy(true);
    setSave('saving');
    try {
      const r = await api.patch<{ plan: Plan }>(`/plans/${plan.id}/report/${section}`, restore ? { restore: true } : { text });
      onSaved(r.plan);
      setEditing(false);
      setSave('saved');
      if (restore) setText(original);
      toast({ tone: 'success', message: restore ? 'Original text restored.' : 'Section saved. It will appear in your download.' });
    } catch (e) {
      setSave('unsaved');
      setErr(e instanceof ApiError ? e.message : 'Couldn’t save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (editing)
    return (
      <div className="stack-sm">
        <label className="sr-only" htmlFor={`ed-${section}`}>
          Edit section text
        </label>
        <textarea id={`ed-${section}`} className="textarea" rows={6} value={text} aria-invalid={!!err} onChange={(e) => { setText(e.target.value); setErr(''); }} autoFocus />
        {err && <p className="field-error" role="alert">{err}</p>}
        <div className="row">
          <Button size="sm" loading={busy} onClick={() => save()}>
            Save section
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { setEditing(false); setText(edited ?? original); setErr(''); }}>
            Cancel
          </Button>
        </div>
      </div>
    );
  return (
    <div className="stack-sm">
      <p>{edited ?? original}</p>
      <div className="row">
        <Button size="sm" variant="text" icon={<Pencil aria-hidden="true" />} onClick={() => setEditing(true)} style={{ paddingLeft: 0 }}>
          Edit section
        </Button>
        {edited !== undefined && (
          <>
            <span className="edited-tag">Edited by you</span>
            <Button size="sm" variant="text" icon={<RotateCcw aria-hidden="true" />} loading={busy} onClick={() => save(true)}>
              Restore original
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** S-12 Final Report Preview (Report and Download) — FR-14, FR-15. */
export default function Report() {
  const { plan, setPlan } = usePlanCtx();
  const nav = useNavigate();
  const [active, setActive] = useState('summary');
  const ready = plan.status === 'complete';
  const m = plan.stages.market.output;
  const b = plan.stages.business.output;
  const f = plan.stages.finance.output;
  const pm = plan.stages.pm.output;
  const p = plan.projection;
  const a = plan.assumptions;

  useEffect(() => {
    if (!ready) return;
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-30% 0px -60% 0px' });
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [ready]);

  const pmWorking = plan.stages.pm.status === 'working';
  if (!ready || !m || !b || !f || !p || !a) {
    const why =
      plan.status === 'needs_decision'
        ? 'Your teammates disagree on a number. Settle it first.'
        : plan.pendingApproval
          ? '1 approval is still waiting.'
          : plan.status === 'error'
            ? 'An agent stopped. Retry it on the Team Floor.'
            : pmWorking
              ? 'The Project Manager Agent is assembling it now.'
              : 'Your AI teammates are still working.';
    return (
      <>
        <PageHead
          crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Report' }]}
          title="Report"
          hint="Read your plan, fix any section, then download it."
          actions={
            <span className="stack-sm" style={{ alignItems: 'flex-end', gap: 4 }}>
              <Button size="lg" disabled icon={<Lock aria-hidden="true" />} aria-describedby="dl-why">
                Download PDF
              </Button>
              <span id="dl-why" className="small muted">
                Available when every stage is approved.
              </span>
            </span>
          }
        />
        <div className="card">
          {pmWorking ? (
            <div className="stack" style={{ padding: 48, alignItems: 'center' }} role="status">
              <span className="spinner spinner-lg" aria-hidden="true" />
              <h2>Building your report…</h2>
              <p className="muted">{plan.stages.pm.activity}</p>
            </div>
          ) : (
            <EmptyState
              icon={<Hourglass />}
              tone="warning"
              title="Your report is not ready yet"
              actions={
                plan.status === 'needs_decision' ? (
                  <ButtonLink to={`/plans/${plan.id}/assumptions`}>Fix disagreement</ButtonLink>
                ) : plan.pendingApproval ? (
                  <ButtonLink to={`/plans/${plan.id}/review`}>Review and Approve</ButtonLink>
                ) : (
                  <ButtonLink to={`/plans/${plan.id}/floor`}>Go to Team Floor</ButtonLink>
                )
              }
            >
              {why}
            </EmptyState>
          )}
        </div>
      </>
    );
  }

  const sources = m.sources;
  const date = new Date(plan.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const demo = !!(m.demo || b.demo);

  return (
    <>
      <PageHead
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Report' }]}
        title="Report"
        hint="Read your plan, fix any section, then download it."
        actions={
          <>
            <Button variant="secondary" icon={<FileText aria-hidden="true" />} onClick={() => nav(`/plans/${plan.id}/download?format=docx`)}>
              Download Word
            </Button>
            <Button size="lg" icon={<FileDown aria-hidden="true" />} onClick={() => nav(`/plans/${plan.id}/download?format=pdf`)}>
              Download PDF
            </Button>
          </>
        }
      />
      <div className="report-layout">
        <nav className="toc" aria-label="Report sections">
          <p className="micro muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 12px 8px' }}>
            Sections
          </p>
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={() => setActive(s.id)}>
              {s.label}
            </a>
          ))}
        </nav>

        <article className="card report-doc" aria-labelledby="rep-title">
          <div className="row-wrap">
            <span className="micro" style={{ fontWeight: 750, color: 'var(--c-primary)', letterSpacing: '0.08em' }}>
              COFOUND STARTUP PLAN
            </span>
            <span className="spacer" />
            {demo && <DemoChip />}
          </div>
          <h2 id="rep-title" style={{ fontSize: 30, margin: '6px 0' }}>
            {plan.title}
          </h2>
          <p className="small muted row" style={{ gap: 6 }}>
            Prepared with CoFound · {date} · <CircleCheck aria-hidden="true" style={{ width: 16, color: 'var(--c-success)' }} /> All stages approved
          </p>

          <div className="grid-3" style={{ marginTop: 24 }}>
            <div className={`kpi ${p.breakEvenMonth ? '' : 'warn'}`}>
              <span className="label">
                <CalendarClock aria-hidden="true" /> Break-even
              </span>
              <span className="value">{p.breakEvenMonth ? `Month ${p.breakEvenMonth}` : 'Not in 12 months'}</span>
              <span className="note">The first month your income covers all costs.</span>
            </div>
            <div className={`kpi ${p.fundingGap > 0 ? 'warn' : ''}`}>
              <span className="label">
                <Wallet aria-hidden="true" /> Funding needed
              </span>
              <span className="value">{pkr(p.peakFundingNeed)}</span>
              <span className="note">{p.fundingGap > 0 ? `${pkr(p.fundingGap)} more than your budget` : 'Covered by your starting budget'}</span>
            </div>
            <div className="kpi">
              <span className="label">
                <Tag aria-hidden="true" /> Price per {a.unitLabel}
              </span>
              <span className="value">{pkr(a.pricePerUnit)}</span>
              <span className="note">Margin {pkr(p.marginPerUnit)} per {a.unitLabel}</span>
            </div>
          </div>

          <section id="summary" className="report-section">
            <h2>
              <span className="n">1</span> Summary
            </h2>
            <Editable plan={plan} section="summary" original={pm?.executiveSummary ?? b.summary} onSaved={setPlan} />
          </section>

          <section id="market" className="report-section">
            <h2>
              <span className="n">2</span> Market research
            </h2>
            <Editable plan={plan} section="market" original={m.summary} onSaved={setPlan} />
            <h3>Customer groups</h3>
            <ul className="prose-list">
              {m.segments.map((s, i) => (
                <li key={i}>
                  <b>{s.name}</b> — {s.description}
                </li>
              ))}
            </ul>
            <h3>Competitors</h3>
            <table className="table table-compact">
              <thead>
                <tr>
                  <th scope="col">Competitor</th>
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
            <h3>Findings</h3>
            <ClaimList claims={m.claims} sources={sources} plan={plan} from="report" />
          </section>

          <section id="business" className="report-section">
            <h2>
              <span className="n">3</span> Business plan and pricing
            </h2>
            <Editable plan={plan} section="business" original={b.summary} onSaved={setPlan} />
            <h3>Value proposition</h3>
            <p>{b.valueProposition}</p>
            <h3>Offerings</h3>
            <div className="offer-grid">
              {b.offerings.map((o, i) => (
                <div key={i} className="offer">
                  <b>{o.name}</b>
                  <span className="price">{pkr(i === 0 ? a.pricePerUnit : o.pricePKR)}</span>
                  <span className="small muted">
                    {o.unit} · {o.description}
                  </span>
                </div>
              ))}
            </div>
            <h3>Go-to-market: first three months</h3>
            <ol className="steps-list">
              {b.goToMarket.map((g, i) => (
                <li key={i}>
                  <b>{g.step}:</b> {g.detail}
                </li>
              ))}
            </ol>
          </section>

          <section id="finance" className="report-section">
            <h2>
              <span className="n">4</span> Twelve-month costs (PKR)
              <span className="spacer" />
              <Link to={`/plans/${plan.id}/assumptions`} className="btn btn-text btn-sm">
                <SlidersHorizontal aria-hidden="true" /> <span>Change the numbers</span>
              </Link>
            </h2>
            <Editable plan={plan} section="finance" original={f.summary} onSaved={setPlan} />
            <h3>Monthly profit</h3>
            <ProfitChart months={p.months} breakEven={p.breakEvenMonth} />
            <h3>Month by month</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="table table-compact">
                <caption className="sr-only">Twelve-month projection in PKR</caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col" className="right">Orders</th>
                    <th scope="col" className="right">Revenue</th>
                    <th scope="col" className="right">Costs</th>
                    <th scope="col" className="right">Profit</th>
                    <th scope="col" className="right">Cash position</th>
                  </tr>
                </thead>
                <tbody>
                  {p.months.map((r) => (
                    <tr key={r.month} style={r.month === p.breakEvenMonth ? { background: 'var(--c-primary-tint)' } : undefined}>
                      <th scope="row" style={{ fontWeight: 600, textTransform: 'none', letterSpacing: 0, fontSize: 15, background: 'transparent', color: 'var(--c-text)' }}>
                        Month {r.month}
                        {r.month === p.breakEvenMonth && <span className="sr-only"> (break-even)</span>}
                      </th>
                      <td className="right num">{r.units}</td>
                      <td className="right num">{pkr(r.revenue)}</td>
                      <td className="right num">{pkr(r.variableCosts + r.fixedCosts)}</td>
                      <td className={`right num ${r.profit < 0 ? 'neg' : ''}`}>{pkr(r.profit)}</td>
                      <td className={`right num ${r.cumulativeCash < 0 ? 'neg' : ''}`}>{pkr(r.cumulativeCash)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="breakeven" className="report-section">
            <h2>
              <span className="n">5</span> Break-even and funding
            </h2>
            <p>
              <b>Break-even</b> means the month when income first covers all monthly costs.{' '}
              {p.breakEvenMonth
                ? `With these numbers that is month ${p.breakEvenMonth}. ${p.paybackMonth ? `The money spent to start is earned back by month ${p.paybackMonth}.` : 'The money spent to start is not earned back within 12 months.'}`
                : 'With these numbers the business does not reach it within 12 months. Try a higher price, lower costs or more orders.'}
            </p>
            <p style={{ marginTop: 10 }}>
              You need about <b>{pkr(p.peakFundingNeed)}</b> in total (startup costs plus early losses).{' '}
              {p.fundingGap > 0 ? `That is ${pkr(p.fundingGap)} more than your starting budget of ${pkr(a.startingBudget)}.` : 'Your starting budget covers this.'}
            </p>
            <h3>Findings</h3>
            <ClaimList claims={f.claims} sources={sources} plan={plan} from="report" />
          </section>

          <section id="sources" className="report-section">
            <h2>
              <span className="n">6</span> Sources
            </h2>
            {sources.length ? (
              <ol className="steps-list">
                {sources.map((s) => (
                  <li key={s.id}>
                    [{s.id}]{' '}
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>{' '}
                    <span className="small muted">— checked {s.checkedAt}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p>No web sources were found. Every claim in this report is a model estimate.</p>
            )}
            <div style={{ marginTop: 20 }}>
              <Banner tone="info">This plan is decision support, not financial advice. Claims marked “Model estimate” have no source — check them before you rely on them.</Banner>
            </div>
          </section>
        </article>
      </div>
    </>
  );
}
