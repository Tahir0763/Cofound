import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BellOff, LogOut, PlayCircle, Trash } from 'lucide-react';
import { Banner, Button, ButtonLink, Dialog, Field, PageHead, Toggle } from '../ui/components';
import { api, ApiError, tokenStore } from '../lib/api';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import type { Settings as S, User } from '../lib/types';
import { desktop } from '../lib/desktop';

const TABS = [
  { id: 'privacy', label: 'Privacy' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'help', label: 'Help' },
  { id: 'ai', label: 'AI connection' },
  { id: 'profile', label: 'Profile' },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** S-14 Settings and Help (Privacy, Preferences, Help, Replay onboarding, Profile). */
export default function Settings() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'privacy') as Tab;
  const { settings, updateSettings, user, steps, refreshCount, signOut, setUser, health } = useSession();
  const [form, setForm] = useState<S>(settings);
  const [busy, setBusy] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('Notification' in window ? Notification.permission : 'unsupported');
  const [name, setName] = useState(user?.name ?? '');
  const [nameErr, setNameErr] = useState('');
  const toast = useToast();
  const nav = useNavigate();

  useEffect(() => setForm(settings), [settings]);
  useEffect(() => void refreshCount(), [refreshCount]);
  const changed = JSON.stringify(form) !== JSON.stringify(settings);

  const save = async () => {
    setBusy(true);
    try {
      await updateSettings(form);
      toast({ tone: 'success', message: 'Settings saved.' });
    } catch (e) {
      toast({ tone: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t save settings. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  /** App-wide state: notification permission. If the browser blocks it, explain how to fix it — never a dead end. */
  const setNotifications = async (on: boolean) => {
    if (!on) return setForm((f) => ({ ...f, notifications: false }));
    if (perm === 'unsupported') return;
    const p = perm === 'granted' ? 'granted' : await Notification.requestPermission();
    setPerm(p);
    setForm((f) => ({ ...f, notifications: p === 'granted' }));
  };

  const deleteAll = async () => {
    setBusy(true);
    try {
      const r = await api.del<{ deleted: number }>('/me/data');
      setAskDelete(false);
      setConfirmText('');
      await refreshCount();
      toast({ tone: 'success', message: `All your data was deleted (${r.deleted} plans).` });
    } catch (e) {
      toast({ tone: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t delete your data. Nothing was removed. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    if (name.trim().length < 2) return setNameErr('Enter your name (at least 2 letters).');
    setBusy(true);
    try {
      const r = await api.patch<{ user: User }>('/auth/profile', { name });
      setUser(r.user, tokenStore.get() ?? '');
      toast({ tone: 'success', message: 'Name updated.' });
    } catch (e) {
      setNameErr(e instanceof ApiError ? (e.fields.name ?? e.message) : 'Couldn’t save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead crumbs={[{ label: 'Settings and Help' }, { label: TABS.find((t) => t.id === tab)!.label }]} title="Settings and Help" hint="Choose what CoFound shares, get help, or replay the tour." />
      <div className="tabs" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} className="tab" aria-selected={tab === t.id} onClick={() => setParams({ tab: t.id })}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid-main-side" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        <div className="stack">
          {tab === 'privacy' && (
            <>
              <section className="card card-pad">
                <h2 style={{ fontSize: 18 }}>What CoFound sends to AI</h2>
                <p className="muted" style={{ marginTop: 6 }}>
                  Only your answers in New Plan (idea, customers, city, area, budget, price) and the numbers you edit. Never your name, email, password or other plans. It goes to the
                  Google Gemini API{health?.ai.mode === 'mock' ? ' — in this demo copy, nothing is sent at all' : ''}.
                </p>
              </section>
              <section className="card card-pad">
                <Toggle checked={form.consentEveryPlan} onChange={(v) => setForm((f) => ({ ...f, consentEveryPlan: v }))} label="Show AI Consent for every new plan" description="Recommended. You see what is sent before anything leaves CoFound." />
              </section>
              <section className="card card-pad row-wrap">
                <span className="stack-sm spacer" style={{ gap: 2 }}>
                  <b>Your data</b>
                  <span className="small muted">
                    {steps.plans ?? 0} plan{steps.plans === 1 ? '' : 's'} saved {user?.isGuest ? 'for this device' : 'in your account'}.
                  </span>
                </span>
                <Button variant="secondary" icon={<Trash aria-hidden="true" />} onClick={() => setAskDelete(true)} disabled={!steps.plans} style={{ color: steps.plans ? 'var(--c-error)' : undefined }}>
                  Delete all my data
                </Button>
              </section>
            </>
          )}

          {tab === 'preferences' && (
            <section className="card card-pad">
              <div className="setting-row">
                <div className="text">
                  <Toggle checked={form.reducedMotion} onChange={(v) => setForm((f) => ({ ...f, reducedMotion: v }))} label="Reduce motion" description="Stops the Team Floor animations and page transitions." />
                </div>
              </div>
              <div className="setting-row">
                <div className="text">
                  <Toggle checked={form.notifications} onChange={setNotifications} label="Notify me when a stage needs me" description="A desktop notification when research is ready to approve or the report is done, even if this tab is in the background." />
                  {perm === 'denied' && (
                    <div style={{ marginTop: 12 }}>
                      <Banner tone="warning" icon={<BellOff aria-hidden="true" />} title="Notifications are blocked by your browser">
                        You’ll still see every update on the Team Floor. To turn them on, click the lock icon next to the web address, allow Notifications, then switch this on again.
                      </Banner>
                    </div>
                  )}
                  {perm === 'unsupported' && <p className="small muted">This browser does not support desktop notifications.</p>}
                </div>
              </div>
            </section>
          )}

          {tab === 'help' && (
            <>
              <section className="card card-pad row-wrap">
                <span className="stack-sm spacer" style={{ gap: 2 }}>
                  <b>Replay onboarding</b>
                  <span className="small muted">See the four AI teammates and the approval steps again.</span>
                </span>
                <Button variant="secondary" icon={<PlayCircle aria-hidden="true" />} onClick={() => nav('/welcome')}>
                  Replay the tour
                </Button>
              </section>
              <section className="card card-pad">
                <h2 style={{ fontSize: 18 }}>Words used in CoFound</h2>
                <dl className="faq">
                  <dt>Confidence (High, Moderate, Low)</dt>
                  <dd>How much evidence supports a claim. Low means: check it before you rely on it. It is not a promise that a claim is true.</dd>
                  <dt>Model estimate</dt>
                  <dd>No source was found, so this is the AI’s best guess based on similar businesses.</dd>
                  <dt>Source</dt>
                  <dd>A web page the claim comes from. Open it to check the fact yourself.</dd>
                  <dt>Break-even</dt>
                  <dd>The first month when your income covers all your monthly costs.</dd>
                  <dt>Funding needed</dt>
                  <dd>Startup costs plus the money lost before break-even — the most cash you need at one time.</dd>
                  <dt>Approval</dt>
                  <dd>You check a stage before the next agent may use it. Nothing moves on until you confirm.</dd>
                  <dt>Disagreement</dt>
                  <dd>Two agents suggest different numbers (usually price). You pick one or type your own.</dd>
                </dl>
              </section>
              <section className="card card-pad">
                <h2 style={{ fontSize: 18 }}>Keyboard</h2>
                <ul className="steps-list" style={{ marginTop: 8 }}>
                  <li><kbd>Tab</kbd> moves between buttons, desks and fields; <kbd>Enter</kbd> opens them.</li>
                  <li><kbd>Esc</kbd> closes any dialog without changing anything.</li>
                  <li><kbd>←</kbd> <kbd>→</kbd> move through the onboarding tour.</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'ai' && (
            <section className="card card-pad stack">
              <div className="row">
                <h2 style={{ fontSize: 18 }}>Google Gemini</h2>
                <span className="spacer" />
                {health?.ai.mode === 'gemini' ? <span className="chip chip-success">Connected · {health.ai.model}</span> : <span className="chip chip-demo">Demo mode</span>}
              </div>
              {health?.ai.mode === 'gemini' ? (
                <p className="muted">Your AI teammates use the Google Gemini API, so research, prices and numbers are written for your own idea. If Google’s newest model is busy, CoFound switches to another Gemini model automatically.</p>
              ) : (
                <p className="muted">Without a key the agents show sample results that are not about your idea. A free key takes one minute: open aistudio.google.com/apikey, sign in with Google and press “Create API key”.</p>
              )}
              {desktop ? (
                <div className="row">
                  <Button onClick={() => void desktop!.openKeyDialog()}>{health?.ai.mode === 'gemini' ? 'Change Gemini key' : 'Connect Gemini'}</Button>
                  <span className="small muted">The key is encrypted with Windows protected storage. CoFound restarts after saving it.</span>
                </div>
              ) : (
                <p className="small muted">
                  Web version: put <code>GEMINI_API_KEY=your-key</code> in <code>server/.env</code> and restart the server. The key stays on the server and is never sent to the browser.
                </p>
              )}
            </section>
          )}

          {tab === 'profile' && (
            <section className="card card-pad stack">
              {user?.isGuest ? (
                <>
                  <h2 style={{ fontSize: 18 }}>You’re using CoFound without an account</h2>
                  <p className="muted">Your plans are saved for this device. Create an account to open them anywhere — your plans move with you.</p>
                  <div className="row">
                    <ButtonLink to="/signin?mode=signup">Create account</ButtonLink>
                    <ButtonLink to="/signin" variant="secondary">
                      Sign in
                    </ButtonLink>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Your name" error={nameErr}>
                    {(p) => <input className="input" style={{ maxWidth: 360 }} value={name} onChange={(e) => { setName(e.target.value); setNameErr(''); }} {...p} />}
                  </Field>
                  <p className="small muted">Email: {user?.email}</p>
                  <div className="row">
                    <Button variant="secondary" loading={busy} onClick={saveName}>
                      Save name
                    </Button>
                    <span className="spacer" />
                    <Button
                      variant="ghost"
                      icon={<LogOut aria-hidden="true" />}
                      onClick={async () => {
                        await signOut();
                        toast({ tone: 'success', message: 'Signed out. Your plans are safe in your account.' });
                        nav('/plans');
                      }}
                    >
                      Sign out
                    </Button>
                  </div>
                </>
              )}
            </section>
          )}

          {(tab === 'privacy' || tab === 'preferences') && (
            <div className="row">
              <span className="spacer" />
              <Button disabled={!changed} loading={busy} onClick={save}>
                Save changes
              </Button>
            </div>
          )}
        </div>

        <aside className="sticky-side">
          <section className="card card-quiet card-pad stack-sm">
            <b>Need help?</b>
            <p className="small muted">Read the guide or watch the tour of your four AI teammates again.</p>
            <a href="?tab=help" onClick={(e) => { e.preventDefault(); setParams({ tab: 'help' }); }}>
              Help and guide
            </a>
            <a href="/welcome" onClick={(e) => { e.preventDefault(); nav('/welcome'); }}>
              Replay onboarding
            </a>
          </section>
        </aside>
      </div>

      <Dialog
        open={askDelete}
        onClose={() => setAskDelete(false)}
        title="Delete all your data?"
        icon={<Trash aria-hidden="true" />}
        tone="danger"
        actions={
          <>
            <Button variant="secondary" onClick={() => setAskDelete(false)}>
              Keep my data
            </Button>
            <Button variant="danger" disabled={confirmText.trim().toUpperCase() !== 'DELETE'} loading={busy} onClick={deleteAll}>
              Delete everything
            </Button>
          </>
        }
      >
        <div className="stack" style={{ marginTop: 8 }}>
          <p className="muted">
            All {steps.plans} plans, their research, approvals and reports will be removed. <b>This can’t be undone.</b>
          </p>
          <Field label='Type DELETE to confirm'>
            {(p) => <input className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" {...p} />}
          </Field>
        </div>
      </Dialog>
    </>
  );
}
