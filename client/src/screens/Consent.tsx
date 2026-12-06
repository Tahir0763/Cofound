import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CloudUpload, EyeOff, Lock, Server, ShieldCheck, WifiOff } from 'lucide-react';
import { Banner, Button, PageHead } from '../ui/components';
import { api, ApiError } from '../lib/api';
import { pkr } from '../lib/format';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import { usePlanCtx } from './PlanLayout';

/** S-06 AI Consent (FR-03). Nothing leaves CoFound before "Allow and Start". */
export default function Consent() {
  const { plan, setPlan } = usePlanCtx();
  const { health } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const nav = useNavigate();
  const toast = useToast();

  if (plan.consentAt) return <Navigate to={`/plans/${plan.id}/floor`} replace />;
  const i = plan.idea;
  const demo = health?.ai.mode !== 'gemini';

  const allow = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ plan: typeof plan }>(`/plans/${plan.id}/start`, { consent: true });
      setPlan(r.plan);
      toast({ tone: 'success', message: 'Your AI teammates have started. The Market Research Agent is working.' });
      nav(`/plans/${plan.id}/floor`);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'X', 'Can’t connect. Nothing was sent.'));
      setBusy(false);
    }
  };

  const rows: [string, string][] = [
    ['Business idea', i.idea],
    ['Customers', i.customers],
    ['City', `${i.city}${i.area ? ` — ${i.area}` : ''}`],
    ['Starting budget', i.budget ? pkr(i.budget) : 'Not given'],
    ['Price', i.price ? `${pkr(i.price)} ${i.priceUnit ?? ''}` : 'Not given'],
  ];

  return (
    <>
      <PageHead
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: 'New Plan', to: `/plans/${plan.id}/idea` }, { label: 'AI Consent' }]}
        title="Before we send your idea to AI"
        hint="Check what leaves CoFound. Nothing is sent until you choose Allow and Start."
        aside={
          <ol className="stepper" aria-label="New plan steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li>
              <span className="step done">1 Describe your idea</span>
            </li>
            <li className="row" style={{ gap: 6 }}>
              <span className="step-sep" aria-hidden="true" />
              <span className="step current" aria-current="step">2 AI consent</span>
            </li>
          </ol>
        }
      />

      <div className="grid-main-side">
        <div className="stack">
          {error && (
            <Banner
              tone="error"
              icon={error.code === 'OFFLINE' ? <WifiOff aria-hidden="true" /> : undefined}
              title="Can’t start your AI teammates"
              actions={<Button variant="secondary" size="sm" onClick={allow}>Try again</Button>}
            >
              {error.message} Nothing was sent, and your answers are saved as a draft.
            </Banner>
          )}
          <section className="card card-pad" aria-labelledby="sent-h">
            <div className="card-head">
              <h2 id="sent-h" className="row">
                <CloudUpload aria-hidden="true" style={{ color: 'var(--c-primary)' }} /> What will be sent
              </h2>
              <Link to={`/plans/${plan.id}/idea`}>Change answers</Link>
            </div>
            <table className="kv">
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <div className="form-actions" style={{ marginTop: 0 }}>
            <Link to={`/plans/${plan.id}/idea`}>Back to New Plan</Link>
            <span className="spacer" />
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                toast({ tone: 'info', message: 'Nothing was sent. Your idea is saved as a draft on My Plans.' });
                nav('/plans');
              }}
            >
              Cancel and keep draft
            </Button>
            <Button size="lg" loading={busy} loadingText="Starting your AI teammates…" onClick={allow} icon={<ShieldCheck aria-hidden="true" />}>
              Allow and Start
            </Button>
          </div>
        </div>

        <aside className="sticky-side">
          <section className="card card-pad stack-sm">
            <h2 style={{ fontSize: 17 }} className="row">
              <Server aria-hidden="true" style={{ width: 20, color: 'var(--c-primary)' }} /> Who receives it
            </h2>
            <p className="small">
              <b>Google Gemini API</b> (Google). CoFound sends only the answers on the left to write your research, plan and numbers.
            </p>
            <p className="small muted">
              Under Google’s Gemini API terms, paid-tier requests are not used to train Google’s models; free-tier requests may be used to improve Google’s products.
              Don’t enter trade secrets or customers’ personal details.
            </p>
            <a className="small" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
              Read the Gemini API terms
            </a>
          </section>
          <section className="card card-pad stack-sm">
            <h2 style={{ fontSize: 17 }} className="row">
              <EyeOff aria-hidden="true" style={{ width: 20, color: 'var(--c-primary)' }} /> What is not sent
            </h2>
            <p className="small muted">Your name, your email, your password and your other plans.</p>
          </section>
          <section className="card card-quiet card-pad stack-sm">
            <h2 style={{ fontSize: 17 }} className="row">
              <Lock aria-hidden="true" style={{ width: 20 }} /> Where your plan is kept
            </h2>
            <p className="small muted">In your CoFound account on our server. Delete it any time from My Plans, or everything at once in Settings and Help.</p>
            <Link className="small" to="/settings?tab=privacy">
              Read privacy details
            </Link>
          </section>
          {demo && (
            <Banner tone="info" title="Demo mode">
              This copy of CoFound has no Gemini key, so nothing leaves the server and the agents show sample results.
            </Banner>
          )}
        </aside>
      </div>
    </>
  );
}
