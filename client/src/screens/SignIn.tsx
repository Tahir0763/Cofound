import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Info, LogIn, Lock } from 'lucide-react';
import { Banner, Button, Crumbs, Field } from '../ui/components';
import { api, ApiError } from '../lib/api';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import type { User } from '../lib/types';

type Mode = 'signin' | 'signup';

/** S-03 Login / Sign Up (optional). Continue without signing in is always one click away. */
export default function SignIn() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<{ tone: 'error' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const { setUser, user, steps } = useSession();
  const toast = useToast();
  const nav = useNavigate();
  const expired = params.get('expired') === '1';

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === 'signup' && name.trim().length < 2) e.name = 'Enter your name (at least 2 letters).';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter an email like name@example.com.';
    if (mode === 'signin' && !password) e.password = 'Enter your password.';
    if (mode === 'signup') {
      if (password.length < 8) e.password = 'Use at least 8 characters for your password.';
      else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) e.password = 'Use at least one letter and one number.';
    }
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`auth-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const r = await api.post<{ token: string; user: User }>('/auth/signup', { name, email, password });
        setUser(r.user, r.token);
        toast({ tone: 'success', message: `Welcome, ${r.user.name}. Your plans are now saved to your account.` });
      } else {
        const r = await api.post<{ token: string; user: User; movedPlans: number }>('/auth/login', { email, password, mergeGuestPlans: true });
        setUser(r.user, r.token);
        toast({ tone: 'success', message: r.movedPlans ? `Signed in. ${r.movedPlans} plan(s) from this device moved to your account.` : `Signed in as ${r.user.name}.` });
      }
      nav('/plans');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        if (err.code === 'LOCKED') setFormError({ tone: 'warning', text: err.message });
        else if (!Object.keys(err.fields).length) setFormError({ tone: 'error', text: err.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
  };

  return (
    <>
      <Crumbs items={[{ label: 'My Plans', to: '/plans' }, { label: mode === 'signin' ? 'Sign in' : 'Create account' }]} />
      <div className="auth-wrap">
        <div className="card card-pad auth-card" style={{ padding: 32 }}>
          <div className="tabs" role="tablist" aria-label="Sign in or create account">
            <button role="tab" className="tab" aria-selected={mode === 'signin'} onClick={() => switchMode('signin')}>
              Sign in
            </button>
            <button role="tab" className="tab" aria-selected={mode === 'signup'} onClick={() => switchMode('signup')}>
              Create account
            </button>
          </div>
          <h1 id="page-title" tabIndex={-1} style={{ fontSize: 26 }}>{mode === 'signin' ? 'Sign in (optional)' : 'Create an account (optional)'}</h1>
          <p className="muted" style={{ margin: '6px 0 20px' }}>
            {mode === 'signin'
              ? 'You don’t need an account. Signing in lets you open your plans on another computer.'
              : `Keep your plans safe and open them anywhere.${user?.isGuest && steps.plans ? ` Your ${steps.plans} plan(s) on this device will move to the new account.` : ''}`}
          </p>
          {expired && (
            <div style={{ marginBottom: 16 }}>
              <Banner tone="warning" title="Your session ended">Sign in again to continue. Nothing you saved has been lost.</Banner>
            </div>
          )}
          {formError && (
            <div style={{ marginBottom: 16 }}>
              <Banner tone={formError.tone} icon={formError.tone === 'warning' ? <Lock aria-hidden="true" /> : undefined}>
                {formError.text}
              </Banner>
            </div>
          )}
          <form className="stack" onSubmit={submit} noValidate>
            {mode === 'signup' && (
              <Field label="Your name" error={errors.name} id="auth-name">
                {(p) => <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} {...p} />}
              </Field>
            )}
            <Field label="Email" error={errors.email} id="auth-email">
              {(p) => <input className="input" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} {...p} />}
            </Field>
            <Field label="Password" error={errors.password} id="auth-password" hint={mode === 'signup' ? 'At least 8 characters, with a letter and a number.' : undefined}>
              {(p) => (
                <div className="input-group">
                  <input
                    className="input"
                    style={{ paddingRight: 52 }}
                    type={show ? 'text' : 'password'}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    {...p}
                  />
                  <button type="button" className="btn btn-ghost btn-icon suffix-btn" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((s) => !s)}>
                    {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                </div>
              )}
            </Field>
            {mode === 'signin' && (
              <div style={{ marginTop: -8, alignSelf: 'flex-end' }}>
                <Button type="button" variant="text" size="sm" onClick={() => setForgot((f) => !f)} aria-expanded={forgot}>
                  Forgot password?
                </Button>
              </div>
            )}
            {forgot && mode === 'signin' && (
              <Banner tone="info" icon={<Info aria-hidden="true" />}>
                Password reset by email is not available in this version. You can keep using CoFound without signing in — your plans stay on this device — or create a new account.
              </Banner>
            )}
            <Button type="submit" block size="lg" loading={busy} loadingText={mode === 'signin' ? 'Signing in…' : 'Creating account…'} icon={<LogIn aria-hidden="true" />}>
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          <p style={{ textAlign: 'center', marginTop: 20 }}>
            <Link to="/plans">Continue without signing in</Link>
          </p>
        </div>
      </div>
    </>
  );
}
