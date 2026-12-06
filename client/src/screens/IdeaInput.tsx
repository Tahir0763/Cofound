import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Save } from 'lucide-react';
import { Banner, Button, Field, PageHead } from '../ui/components';
import { api, ApiError } from '../lib/api';
import type { Idea, Plan } from '../lib/types';
import { inWords, parseMoney } from '../lib/format';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import { useSaveState } from '../layout/AppShell';

interface Form { idea: string; customers: string; city: string; area: string; budget: string; price: string; priceUnit: string }

const toForm = (i?: Idea): Form => ({
  idea: i?.idea ?? '',
  customers: i?.customers ?? '',
  city: i?.city ?? '',
  area: i?.area ?? '',
  budget: i?.budget ? String(i.budget) : '',
  price: i?.price ? String(i.price) : '',
  priceUnit: i?.priceUnit ?? '',
});

/** Same rules and messages as the server (server/src/validation.ts). */
export function validateIdea(f: Form, complete: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (complete) {
    if (f.idea.trim().length < 15) e.idea = 'Describe your idea in at least 15 characters, for example "A tiffin service for students".';
    if (f.customers.trim().length < 5) e.customers = 'Tell us who your customers are, for example "university students".';
    if (!f.city) e.city = 'Choose the city where you will start.';
  }
  if (f.idea.length > 600) e.idea = 'Keep your idea under 600 characters. You can add detail later.';
  const b = parseMoney(f.budget);
  if (Number.isNaN(b)) e.budget = 'Write the budget in PKR, for example 150000 or 1.5 lakh.';
  else if (b !== null && b > 1_000_000_000) e.budget = 'Starting budget looks too large. Check the number of zeros.';
  const p = parseMoney(f.price);
  if (Number.isNaN(p)) e.price = 'Write the price in PKR, for example 250.';
  else if (p !== null && p <= 0) e.price = 'Price must be more than 0.';
  return e;
}

const payload = (f: Form) => ({
  idea: f.idea.trim(),
  customers: f.customers.trim(),
  city: f.city,
  area: f.area.trim(),
  budget: parseMoney(f.budget),
  price: parseMoney(f.price),
  priceUnit: f.priceUnit.trim() ? (/^per\s/i.test(f.priceUnit.trim()) ? f.priceUnit.trim() : `per ${f.priceUnit.trim()}`) : '',
});

const ORDER: (keyof Form)[] = ['idea', 'customers', 'city', 'area', 'budget', 'price', 'priceUnit'];

/** S-05 Idea Input — new plan or a saved draft. */
export default function IdeaInput({ plan }: { plan?: Plan }) {
  const { health, settings, refreshCount } = useSession();
  const [form, setForm] = useState<Form>(() => toForm(plan?.idea));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<'draft' | 'continue' | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const planId = useRef<string | null>(plan?.id ?? null);
  const dirty = useRef(false);
  const nav = useNavigate();
  const toast = useToast();
  const setSave = useSaveState();
  const cities = health?.cities ?? [];

  useEffect(() => {
    document.getElementById('page-title')?.focus();
  }, []);

  // Autosave an existing draft 1.2 s after the last change.
  useEffect(() => {
    if (!planId.current || !dirty.current) return;
    setSave('unsaved');
    const t = setTimeout(async () => {
      const e = validateIdea(form, false);
      if (Object.keys(e).length) return;
      setSave('saving');
      try {
        await api.patch(`/plans/${planId.current}/idea`, payload(form));
        setSave('draft-saved');
      } catch {
        setSave('unsaved');
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [form, setSave]);

  const set = (k: keyof Form) => (v: string) => {
    dirty.current = true;
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (touched[k] || errors[k]) {
        const e = validateIdea(next, true);
        setErrors((old) => ({ ...old, [k]: e[k] ?? '' }));
      }
      return next;
    });
  };
  const blur = (k: keyof Form) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    const e = validateIdea(form, true);
    if (form[k] !== '' || k === 'city') setErrors((old) => ({ ...old, [k]: e[k] ?? '' }));
  };

  const persist = async (): Promise<string> => {
    if (planId.current) {
      await api.patch(`/plans/${planId.current}/idea`, payload(form));
      return planId.current;
    }
    const r = await api.post<{ plan: Plan }>('/plans', payload(form));
    planId.current = r.plan.id;
    void refreshCount();
    return r.plan.id;
  };

  const saveDraft = async () => {
    const e = validateIdea(form, false);
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setBusy('draft');
    setServerError(null);
    try {
      const id = await persist();
      dirty.current = false;
      setSave('draft-saved');
      toast({ tone: 'success', message: 'Draft saved. It’s on My Plans whenever you want to continue.' });
      nav(`/plans/${id}/idea`, { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Couldn’t save the draft. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const submit = async (ev?: FormEvent) => {
    ev?.preventDefault();
    const e = validateIdea(form, true);
    setErrors(e);
    setTouched(Object.fromEntries(ORDER.map((k) => [k, true])));
    const first = ORDER.find((k) => e[k]);
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setBusy('continue');
    setServerError(null);
    try {
      const id = await persist();
      dirty.current = false;
      if (settings.consentEveryPlan) nav(`/plans/${id}/consent`);
      else {
        // The founder turned off the consent screen in Settings, which counts as standing consent.
        await api.post(`/plans/${id}/start`, { consent: true });
        nav(`/plans/${id}/floor`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setServerError(Object.keys(err.fields).length ? null : err.message);
      } else setServerError('Couldn’t save your idea. Try again.');
    } finally {
      setBusy(null);
    }
  };

  /** Enter in the idea box moves to the next question (Phase 3, P3 pressed Enter expecting to move on). */
  const ideaKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      document.getElementById('f-customers')?.focus();
    }
  };

  const budget = parseMoney(form.budget);
  const price = parseMoney(form.price);

  return (
    <>
      <PageHead
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: 'New Plan' }]}
        title="New Plan"
        hint="Tell us about your idea in your own words. You can change it later."
        aside={
          <ol className="stepper" aria-label="New plan steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li>
              <span className="step current" aria-current="step">1 Describe your idea</span>
            </li>
            <li className="row" style={{ gap: 6 }}>
              <span className="step-sep" aria-hidden="true" />
              <span className="step">2 AI consent</span>
            </li>
          </ol>
        }
      />

      <div className="grid-main-side">
        <form className="card card-pad stack" style={{ gap: 22, padding: 28 }} onSubmit={submit} noValidate aria-label="Describe your idea">
          {serverError && <Banner tone="error">{serverError}</Banner>}
          <Field
            id="f-idea"
            required
            label={<><span className="q-num">1</span> What is your business idea?</>}
            hint="Write it the way you would explain it to a friend. Press Enter for the next question."
            error={errors.idea || undefined}
            counter={`${form.idea.length} / 600`}
          >
            {(p) => (
              <textarea
                className="textarea"
                rows={3}
                maxLength={600}
                placeholder="e.g. A tiffin service that delivers home-cooked lunch to university students in Faisalabad"
                value={form.idea}
                onChange={(e) => set('idea')(e.target.value)}
                onBlur={blur('idea')}
                onKeyDown={ideaKey}
                {...p}
              />
            )}
          </Field>
          <Field id="f-customers" required label={<><span className="q-num">2</span> Who are your customers?</>} error={errors.customers || undefined}>
            {(p) => <input className="input" placeholder="e.g. Students and hostel residents near campus" value={form.customers} onChange={(e) => set('customers')(e.target.value)} onBlur={blur('customers')} {...p} />}
          </Field>
          <div className="grid-2">
            <Field id="f-city" required label={<><span className="q-num">3</span> Where will you start?</>} error={errors.city || undefined}>
              {(p) => (
                <select className="select" value={form.city} onChange={(e) => set('city')(e.target.value)} onBlur={blur('city')} {...p}>
                  <option value="">Choose a city</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field id="f-area" optional label="Area or neighbourhood" hint="e.g. Gulberg, near GCUF, DHA Phase 5">
              {(p) => <input className="input" maxLength={80} value={form.area} onChange={(e) => set('area')(e.target.value)} {...p} />}
            </Field>
          </div>
          <div className="grid-2">
            <Field
              id="f-budget"
              optional
              label={<><span className="q-num">4</span> Starting budget</>}
              error={errors.budget || undefined}
              hint={budget && !Number.isNaN(budget) ? `= PKR ${budget.toLocaleString('en-PK')} (${inWords(budget)})` : 'Digits or lakh both work: 150000 or 1.5 lakh'}
            >
              {(p) => (
                <div className="input-group">
                  <span className="prefix" aria-hidden="true">PKR</span>
                  <input className="input" inputMode="decimal" placeholder="150000" value={form.budget} onChange={(e) => set('budget')(e.target.value)} onBlur={blur('budget')} {...p} />
                </div>
              )}
            </Field>
            <Field
              id="f-price"
              optional
              label={<><span className="q-num">5</span> Price in mind</>}
              error={errors.price || undefined}
              hint={price && !Number.isNaN(price) ? `= PKR ${price.toLocaleString('en-PK')}${form.priceUnit ? ` ${/^per\s/i.test(form.priceUnit) ? '' : 'per '}${form.priceUnit}` : ''}` : 'Leave empty if you’re not sure — the agents will suggest one.'}
            >
              {(p) => (
                <div className="row" style={{ gap: 8 }}>
                  <div className="input-group" style={{ flex: 1 }}>
                    <span className="prefix" aria-hidden="true">PKR</span>
                    <input className="input" inputMode="decimal" placeholder="250" value={form.price} onChange={(e) => set('price')(e.target.value)} onBlur={blur('price')} {...p} />
                  </div>
                  <label className="sr-only" htmlFor="f-unit">
                    Price is per
                  </label>
                  <input id="f-unit" className="input" style={{ width: 170 }} placeholder="per lunch box" maxLength={40} value={form.priceUnit} onChange={(e) => set('priceUnit')(e.target.value)} />
                </div>
              )}
            </Field>
          </div>
          <div className="form-actions">
            <Link to="/plans">Cancel</Link>
            <span className="spacer" />
            <Button type="button" variant="secondary" icon={<Save aria-hidden="true" />} loading={busy === 'draft'} loadingText="Saving…" disabled={busy === 'continue'} onClick={saveDraft}>
              Save draft
            </Button>
            <Button type="submit" size="lg" icon={<ArrowRight aria-hidden="true" />} loading={busy === 'continue'} loadingText="Saving…" disabled={busy === 'draft'}>
              Continue
            </Button>
          </div>
        </form>

        <aside className="sticky-side" aria-label="What happens next">
          <div className="card card-quiet card-pad stack">
            <h2 style={{ fontSize: 18 }}>What happens next</h2>
            <ol className="next-list">
              <li>You check exactly what is sent to AI.</li>
              <li>Your four AI teammates start working.</li>
              <li>You approve each stage before the next one.</li>
            </ol>
            <p className="small muted row" style={{ alignItems: 'flex-start', gap: 8 }}>
              <Check aria-hidden="true" style={{ width: 18, flex: 'none', color: 'var(--c-success)' }} />
              No set-up needed. You can change any answer later.
            </p>
          </div>
          <div className="card card-pad stack-sm">
            <b>Tip</b>
            <p className="small muted">Name a real place and real customers. “Students near GCUF” gives better research than “young people”.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
