import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw, Scale, TriangleExclamationPoint, Hourglass } from 'lucide-react';
import { Banner, Button, ButtonLink, Dialog, EmptyState, PageHead, SourceBadge } from '../ui/components';
import { api, ApiError } from '../lib/api';
import { inWords, pkr } from '../lib/format';
import { useToast } from '../state/toast';
import { useSaveState } from '../layout/AppShell';
import { usePlanCtx } from './PlanLayout';
import type { Assumptions, Plan, Projection } from '../lib/types';

type Choice = 'business' | 'finance' | 'founder';

/** S-11 Assumption Editor: settle a disagreement (UC-05) and change price/cost assumptions with a preview (US-07). */
export default function AssumptionEditor() {
  const { plan, setPlan } = usePlanCtx();
  const nav = useNavigate();
  const toast = useToast();
  const setSave = useSaveState();
  const open = plan.disagreements.find((d) => d.status === 'open');
  const [a, setA] = useState<Assumptions | null>(plan.assumptions);
  const [text, setText] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState<Choice | null>(null);
  const [own, setOwn] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ projection: Projection; affected: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoreAsk, setRestoreAsk] = useState(false);
  const [saved, setSaved] = useState(false);
  const leaving = useRef(false); // set just before navigating away after a successful save

  useEffect(() => {
    if (!a && plan.assumptions) setA(plan.assumptions);
  }, [plan.assumptions, a]);

  // The working copy, with the disagreement choice applied.
  const draft = useMemo<Assumptions | null>(() => {
    if (!a) return null;
    if (!open || !choice) return a;
    const v = choice === 'founder' ? Number(own) : open.positions.find((p) => p.agent === choice)!.value;
    return { ...a, pricePerUnit: Number.isFinite(v) && v > 0 ? Math.round(v) : a.pricePerUnit };
  }, [a, open, choice, own]);

  const dirty = !!draft && !!plan.assumptions && (JSON.stringify(draft) !== JSON.stringify(plan.assumptions) || !!choice);
  useEffect(() => setSave(dirty && !saved ? 'unsaved' : 'saved'), [dirty, saved, setSave]);

  // Live preview of what changes (computed on the server, nothing stored).
  useEffect(() => {
    if (!draft || !dirty || Object.values(errors).some(Boolean)) {
      setPreview(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setPreview(await api.post(`/plans/${plan.id}/assumptions/preview`, { assumptions: draft }));
      } catch {
        setPreview(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [draft, dirty, errors, plan.id]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved && !leaving.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty && !saved) e.preventDefault();
    };
    window.addEventListener('beforeunload', before);
    return () => window.removeEventListener('beforeunload', before);
  }, [dirty, saved]);

  if (!plan.assumptions || !a || !draft) {
    return (
      <>
        <PageHead back={{ to: `/plans/${plan.id}/floor`, label: 'Back to Team Floor' }} title="Assumption Editor" />
        <div className="card">
          <EmptyState icon={<Hourglass />} title="No numbers to edit yet" actions={<ButtonLink to={`/plans/${plan.id}/floor`}>Back to Team Floor</ButtonLink>}>
            Prices and costs appear after you approve the business plan and the Financial Projections Agent finishes.
          </EmptyState>
        </div>
      </>
    );
  }

  /** Number fields keep the typed text so a half-typed value never jumps around. */
  const num = (key: string, label: string, get: (x: Assumptions) => number, put: (x: Assumptions, v: number) => Assumptions, opts: { money?: boolean; suffix?: string; min?: number; max?: number } = {}) => {
    const shown = text[key] ?? String(get(a));
    const err = errors[key];
    return (
      <div className="setting-row" style={{ padding: '12px 0' }} key={key}>
        <label className="text" htmlFor={`as-${key}`}>
          <b>{label}</b>
          {opts.money && get(a) >= 1000 && <span className="small muted">{inWords(get(a))}</span>}
          {err && (
            <span className="field-error" id={`as-${key}-err`} role="alert">
              <TriangleExclamationPoint aria-hidden="true" />
              {err}
            </span>
          )}
        </label>
        <div className="input-group" style={{ width: 210 }}>
          {opts.money && <span className="prefix">PKR</span>}
          <input
            id={`as-${key}`}
            className="input num"
            inputMode="decimal"
            value={shown}
            aria-invalid={!!err}
            aria-describedby={err ? `as-${key}-err` : undefined}
            onChange={(e) => {
              const raw = e.target.value.replace(/,/g, '');
              setText((t) => ({ ...t, [key]: e.target.value }));
              setSaved(false);
              const v = Number(raw);
              let msg = '';
              if (raw.trim() === '') msg = `${label} can’t be empty. Use 0 if there is none.`;
              else if (!Number.isFinite(v)) msg = `${label} must be a number.`;
              else if (v < (opts.min ?? 0)) msg = `${label} can’t be lower than ${opts.min ?? 0}.`;
              else if (opts.max !== undefined && v > opts.max) msg = `${label} above ${opts.max} is not realistic.`;
              setErrors((er) => ({ ...er, [key]: msg }));
              if (!msg) setA((x) => (x ? put(x, opts.money ? Math.round(v) : v) : x));
            }}
          />
          {opts.suffix && <span className="prefix" style={{ borderRadius: '0 10px 10px 0', borderLeft: 0, borderRight: '1.5px solid var(--c-border-strong)' }}>{opts.suffix}</span>}
        </div>
      </div>
    );
  };

  const save = async () => {
    if (Object.values(errors).some(Boolean)) {
      document.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    if (open && choice === 'founder' && !(Number(own) > 0)) {
      setErrors((e) => ({ ...e, own: 'Enter your own price in PKR, for example 2400.' }));
      return;
    }
    if (open && !choice) {
      setErrors((e) => ({ ...e, choice: 'Choose one of the three options to settle the disagreement.' }));
      document.getElementById('dis-h')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBusy(true);
    try {
      const r = await api.put<{ plan: Plan; affected: string[] }>(`/plans/${plan.id}/assumptions`, {
        assumptions: draft,
        ...(open && choice ? { resolveDisagreement: { id: open.id, choice } } : {}),
      });
      setSaved(true);
      leaving.current = true;
      setPlan(r.plan);
      setA(r.plan.assumptions);
      setText({});
      setChoice(null);
      toast({ tone: 'success', message: open ? 'Disagreement settled. The Project Manager Agent is updating your report.' : `Saved. ${r.affected.length ? `${r.affected.join(', ')} recalculated.` : ''}` });
      nav(open ? `/plans/${plan.id}/floor` : `/plans/${plan.id}/report`);
    } catch (e) {
      if (e instanceof ApiError) {
        const f: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.fields)) f[k.replace('assumptions.', '')] = v;
        setErrors(f);
        toast({ tone: 'error', message: e.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ plan: Plan }>(`/plans/${plan.id}/assumptions/restore`);
      setPlan(r.plan);
      setA(r.plan.assumptions);
      setText({});
      setErrors({});
      setRestoreAsk(false);
      toast({ tone: 'success', message: 'The agents’ original numbers are back.' });
    } finally {
      setBusy(false);
    }
  };

  const before = plan.projection!;
  const after = preview?.projection;
  const sources = plan.stages.market.output?.sources ?? [];
  const unit = a.unitLabel;

  return (
    <>
      <PageHead
        back={{ to: `/plans/${plan.id}/floor`, label: 'Back to Team Floor' }}
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Team Floor', to: `/plans/${plan.id}/floor` }, { label: 'Assumption Editor' }]}
        title="Assumption Editor"
        hint="Change a number and see which sections it affects before you save."
      />
      <div className="grid-main-side">
        <div className="stack">
          {open && (
            <section className="card card-accent card-pad stack" aria-labelledby="dis-h" role="radiogroup" aria-describedby={errors.choice ? 'choice-err' : undefined}>
              <h2 id="dis-h" className="row">
                <Scale aria-hidden="true" style={{ color: 'var(--c-warning)' }} /> Your teammates disagree: {open.topic.toLowerCase()}
              </h2>
              {errors.choice && (
                <p className="field-error" id="choice-err" role="alert">
                  <TriangleExclamationPoint aria-hidden="true" /> {errors.choice}
                </p>
              )}
              <div className="grid-3">
                {open.positions.map((p) => {
                  const fake = { id: 'x', heading: '', text: '', confidence: 'Moderate' as const, reason: '', sourceId: p.sourceId };
                  return (
                    <label key={p.agent} className="radio-card" data-checked={choice === p.agent}>
                      <input type="radio" name="dis" checked={choice === p.agent} onChange={() => { setChoice(p.agent as Choice); setSaved(false); setErrors((e) => ({ ...e, choice: '' })); }} />
                      <span className="dot" aria-hidden="true" />
                      <span className="stack-sm" style={{ gap: 4 }}>
                        <b style={{ fontSize: 20 }} className="num">{pkr(p.value)}</b>
                        <span className="small">{p.agent === 'business' ? 'Business Plan Agent' : 'Financial Projections Agent'}</span>
                        <span className="small muted">{p.reason}</span>
                        <span onClick={(e) => e.preventDefault()}>
                          {p.sourceId ? <SourceBadge claim={fake} sources={sources} to={`/plans/${plan.id}/review`} /> : <span className="badge-btn badge-estimate" style={{ cursor: 'default' }}>Model estimate</span>}
                        </span>
                      </span>
                    </label>
                  );
                })}
                <label className="radio-card" data-checked={choice === 'founder'}>
                  <input type="radio" name="dis" checked={choice === 'founder'} onChange={() => { setChoice('founder'); setSaved(false); setErrors((e) => ({ ...e, choice: '' })); }} />
                  <span className="dot" aria-hidden="true" />
                  <span className="stack-sm" style={{ gap: 6, flex: 1 }}>
                    <b>Use my own price</b>
                    <span className="input-group">
                      <span className="prefix">PKR</span>
                      <input
                        className="input"
                        inputMode="numeric"
                        aria-label={`Your own price per ${unit} in PKR`}
                        aria-invalid={!!errors.own}
                        value={own}
                        onFocus={() => setChoice('founder')}
                        onChange={(e) => { setOwn(e.target.value.replace(/[^0-9]/g, '')); setErrors((er) => ({ ...er, own: '' })); }}
                      />
                    </span>
                    {errors.own && <span className="field-error" role="alert">{errors.own}</span>}
                  </span>
                </label>
              </div>
            </section>
          )}

          <section className="card card-pad" aria-labelledby="other-h">
            <h2 id="other-h" style={{ marginBottom: 4 }}>
              {open ? 'Other assumptions' : 'Assumptions'}
            </h2>
            <p className="small muted" style={{ marginBottom: 8 }}>
              Numbers from the Financial Projections Agent. All money is in PKR.
            </p>
            {!open && num('pricePerUnit', `Price per ${unit}`, (x) => x.pricePerUnit, (x, v) => ({ ...x, pricePerUnit: v }), { money: true, min: 1 })}
            {num('unitsPerWeek', 'Orders per week (month 1)', (x) => x.unitsPerWeek, (x, v) => ({ ...x, unitsPerWeek: v }))}
            {num('monthlyGrowthPct', 'Growth in orders each month', (x) => x.monthlyGrowthPct, (x, v) => ({ ...x, monthlyGrowthPct: v }), { suffix: '%', min: -50, max: 100 })}
            {num('variableCostPerUnit', `Ingredient or material cost per ${unit}`, (x) => x.variableCostPerUnit, (x, v) => ({ ...x, variableCostPerUnit: v }), { money: true })}
            {num('deliveryCostPerUnit', `Delivery cost per ${unit}`, (x) => x.deliveryCostPerUnit, (x, v) => ({ ...x, deliveryCostPerUnit: v }), { money: true })}
            {a.fixedMonthly.map((l, i) =>
              num(`fixed${i}`, `Monthly: ${l.label}`, (x) => x.fixedMonthly[i].amount, (x, v) => ({ ...x, fixedMonthly: x.fixedMonthly.map((f, j) => (j === i ? { ...f, amount: v } : f)) }), { money: true }),
            )}
            {a.startupCosts.map((l, i) =>
              num(`start${i}`, `One-time: ${l.label}`, (x) => x.startupCosts[i].amount, (x, v) => ({ ...x, startupCosts: x.startupCosts.map((f, j) => (j === i ? { ...f, amount: v } : f)) }), { money: true }),
            )}
            {num('startingBudget', 'Starting budget', (x) => x.startingBudget, (x, v) => ({ ...x, startingBudget: v }), { money: true })}
          </section>
        </div>

        <aside className="sticky-side">
          {/* Save stays visible while scrolling the long list of numbers (Fitts's law; Phase 4 change). */}
          <section className="card card-accent card-pad stack-sm" aria-label="Save changes">
            <Button block size="lg" loading={busy} loadingText="Recalculating…" onClick={save} disabled={!dirty && !open}>
              {open ? 'Save and settle' : 'Save'}
            </Button>
            <Button block variant="secondary" onClick={() => nav(`/plans/${plan.id}/floor`)}>
              Cancel
            </Button>
          </section>
          <section className="card card-pad stack-sm" aria-live="polite" aria-labelledby="chg-h">
            <h2 id="chg-h" style={{ fontSize: 17 }}>
              Sections that will change
            </h2>
            {preview && preview.affected.length ? (
              <ul className="steps-list">
                {preview.affected.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            ) : (
              <p className="small muted">{dirty ? 'Working it out…' : 'Change a number to see what it affects. These are recalculated after you save.'}</p>
            )}
          </section>
          <section className="card card-pad stack" aria-live="polite">
            <h2 style={{ fontSize: 17 }}>Before → after</h2>
            {[
              ['Break-even', before.breakEvenMonth ? `Month ${before.breakEvenMonth}` : 'None', after ? (after.breakEvenMonth ? `Month ${after.breakEvenMonth}` : 'None') : null],
              ['Funding needed', pkr(before.peakFundingNeed), after ? pkr(after.peakFundingNeed) : null],
              ['12-month profit', pkr(before.totalProfit), after ? pkr(after.totalProfit) : null],
            ].map(([k, b, c]) => (
              <div key={k} className="stack-sm" style={{ gap: 2 }}>
                <span className="micro muted" style={{ fontWeight: 650, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k}</span>
                <span className="row num" style={{ gap: 8, fontWeight: 650 }}>
                  {b}
                  {c && c !== b && (
                    <>
                      <ArrowRight aria-label="changes to" style={{ width: 16 }} /> <span style={{ color: 'var(--c-primary)' }}>{c}</span>
                    </>
                  )}
                </span>
              </div>
            ))}
          </section>
          <section className="card card-quiet card-pad stack-sm">
            <Button variant="text" size="sm" style={{ alignSelf: 'flex-start', paddingLeft: 0 }} icon={<RotateCcw aria-hidden="true" />} onClick={() => setRestoreAsk(true)}>
              Restore original
            </Button>
            <p className="small muted">Puts back the numbers your teammates suggested.</p>
          </section>
          {open && <Banner tone="info">The report and download stay locked until you settle this.</Banner>}
        </aside>
      </div>

      <Dialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Discard your changes?"
        icon={<TriangleExclamationPoint aria-hidden="true" />}
        tone="warning"
        actions={
          <>
            <Button variant="secondary" onClick={() => blocker.reset?.()}>
              Keep editing
            </Button>
            <Button variant="danger" onClick={() => blocker.proceed?.()}>
              Discard changes
            </Button>
          </>
        }
      >
        <p className="muted">You changed some numbers but didn’t save them. If you leave now, the plan keeps its current numbers.</p>
      </Dialog>

      <Dialog
        open={restoreAsk}
        onClose={() => setRestoreAsk(false)}
        title="Restore the original numbers?"
        icon={<RotateCcw aria-hidden="true" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRestoreAsk(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={restore}>
              Restore original
            </Button>
          </>
        }
      >
        <p className="muted">Every price and cost goes back to what the Financial Projections Agent suggested. Your disagreement choice is kept.</p>
      </Dialog>
    </>
  );
}
