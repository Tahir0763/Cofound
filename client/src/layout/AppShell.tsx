import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { X, ClipboardCheck, Cloud, FileText, House, LayoutGrid, LogIn, Settings, ShieldCheck, Sparkles, WifiOff, Check, LoaderCircle } from 'lucide-react';
import { Logo, DemoChip, Dialog, Button } from '../ui/components';
import { useSession } from '../state/session';
import { useToast } from '../state/toast';
import { useOnline } from '../state/useOnline';
import type { Plan } from '../lib/types';
import { desktop } from '../lib/desktop';

/* ---------------- save-state slot (top bar) ---------------- */
export type SaveState = 'saved' | 'saving' | 'unsaved' | 'draft-saved' | null;
const SaveCtx = createContext<(s: SaveState) => void>(() => {});
export const useSaveState = () => useContext(SaveCtx);

function SaveIndicator({ state }: { state: SaveState }) {
  if (!state) return null;
  if (state === 'saving')
    return (
      <span className="save-state" role="status">
        <LoaderCircle className="spin-slow" style={{ color: 'var(--c-text-muted)' }} aria-hidden="true" /> Saving…
      </span>
    );
  if (state === 'unsaved')
    return (
      <span className="save-state" role="status" style={{ color: 'var(--c-warning)', fontWeight: 600 }}>
        Unsaved changes
      </span>
    );
  return (
    <span className="save-state" role="status">
      <Check aria-hidden="true" /> {state === 'draft-saved' ? 'Draft saved' : 'Saved'}
    </span>
  );
}

export function AppShell({ plan, children }: { plan?: Plan | null; children: ReactNode }) {
  const { user, health } = useSession();
  const online = useOnline();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [save, setSave] = useState<SaveState>(null);
  const [demoHidden, setDemoHidden] = useState(() => {
    try {
      return sessionStorage.getItem('cofound.demoBarHidden') === '1';
    } catch {
      return false;
    }
  });
  const hideDemo = () => {
    setDemoHidden(true);
    try {
      sessionStorage.setItem('cofound.demoBarHidden', '1');
    } catch {
      /* ignore */
    }
  };
  useEffect(() => setSave(plan ? 'saved' : null), [plan?.id, loc.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const planItems = [
    { key: 'floor', label: 'Team Floor', sub: 'AI team progress', Icon: LayoutGrid, to: plan ? `/plans/${plan.id}/floor` : null, match: ['/floor', '/agents/'] },
    { key: 'review', label: 'Review and Approve', Icon: ClipboardCheck, to: plan ? `/plans/${plan.id}/review` : null, match: ['/review', '/sources/', '/assumptions'], count: plan?.pendingApproval ? 1 : 0 },
    { key: 'report', label: 'Report and Download', Icon: FileText, to: plan ? `/plans/${plan.id}/report` : null, match: ['/report', '/download'] },
  ];
  const isCurrent = (m: string[]) => !!plan && m.some((x) => loc.pathname.includes(x));
  const planOpenToast = () =>
    toast({ tone: 'info', message: 'Open a plan first: choose one from My Plans, or start a New Plan.' });

  return (
    <SaveCtx.Provider value={setSave}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <div className="shell">
        <aside className="sidebar" aria-label="Main">
          <Link to="/plans" className="brand" aria-label="CoFound — go to My Plans">
            <Logo />
            <span className="brand-name">
              Co<span>Found</span>
            </span>
          </Link>
          <nav className="nav">
            <NavLink to="/plans" end className="nav-item" aria-current={loc.pathname === '/plans' || loc.pathname === '/plans/new' || loc.pathname.endsWith('/idea') || loc.pathname.endsWith('/consent') ? 'page' : undefined}>
              <House aria-hidden="true" />
              <span>My Plans</span>
            </NavLink>
            <p className="nav-label" id="plan-nav">
              {plan ? 'This plan' : 'Open a plan to use'}
            </p>
            {planItems.map((it) =>
              it.to ? (
                <Link key={it.key} to={it.to} className="nav-item" aria-current={isCurrent(it.match) ? 'page' : undefined}>
                  <it.Icon aria-hidden="true" />
                  <span>
                    {it.label}
                    {it.sub && <span className="sub">{it.sub}</span>}
                  </span>
                  {!!it.count && (
                    <span className="count" aria-label="1 stage waiting">
                      1
                    </span>
                  )}
                </Link>
              ) : (
                <button key={it.key} className="nav-item" aria-disabled="true" aria-describedby="plan-nav" onClick={planOpenToast}>
                  <it.Icon aria-hidden="true" />
                  <span>
                    {it.label}
                    {it.sub && <span className="sub">{it.sub}</span>}
                  </span>
                </button>
              ),
            )}
            <p className="nav-label">You</p>
            <NavLink to="/settings" className="nav-item">
              <Settings aria-hidden="true" />
              <span>Settings and Help</span>
            </NavLink>
          </nav>
          <div className="sidebar-foot">
            <span className="row">
              {user?.isGuest ? <ShieldCheck aria-hidden="true" /> : <Cloud aria-hidden="true" />}
              {user?.isGuest ? 'Saved on this device' : 'Saved to your account'}
            </span>
            <span className="row">
              <Sparkles aria-hidden="true" />
              {health?.ai.mode === 'gemini' ? 'AI: Google Gemini' : 'AI: demo mode'}
            </span>
          </div>
        </aside>

        <div className="main">
          {!online && (
            <div className="offline-bar" role="alert">
              <WifiOff aria-hidden="true" />
              You’re offline. Your saved plans are still here; new AI work will wait until you reconnect.
            </div>
          )}
          {health?.ai.mode === 'mock' && !demoHidden && (
            <div className="demo-bar" role="status">
              <Sparkles aria-hidden="true" />
              <span>
                <b>Demo mode:</b> the AI teammates show sample results, not real research on your idea. Connect Google Gemini to get results about your own business.
              </span>
              <button className="btn btn-sm demo-bar-btn" onClick={() => (desktop ? void desktop.openKeyDialog() : nav('/settings?tab=ai'))}>
                Connect Gemini
              </button>
              <button className="btn btn-ghost btn-icon" aria-label="Hide this message for now" onClick={hideDemo}>
                <X aria-hidden="true" />
              </button>
            </div>
          )}
          <header className="topbar">
            <p className="plan-name">{plan ? <>Plan: <b>{plan.title}</b></> : <b>CoFound</b>}</p>
            <span className="spacer" />
            <SaveIndicator state={save} />
            {health?.ai.mode === 'mock' && <DemoChip />}
            {user?.isGuest ? (
              <Link to="/signin" className="btn btn-secondary btn-sm">
                <LogIn aria-hidden="true" /> <span>Sign in</span>
              </Link>
            ) : (
              <button className="avatar" style={{ border: 0, cursor: 'pointer' }} onClick={() => nav('/settings?tab=profile')} aria-label={`Signed in as ${user?.name}. Open profile`}>
                {(user?.name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
              </button>
            )}
          </header>
          <main id="main" className="content" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
      <SessionExpiredDialog />
    </SaveCtx.Provider>
  );
}

/** App-wide state: session expired. Work is never lost; the user signs in again or continues as a guest. */
function SessionExpiredDialog() {
  const { expired, dismissExpired, user, retry } = useSession();
  const nav = useNavigate();
  return (
    <Dialog
      open={!!expired && !!user}
      onClose={dismissExpired}
      title="Your session has ended"
      icon={<LogIn aria-hidden="true" />}
      tone="warning"
      actions={
        <>
          <Button variant="secondary" onClick={() => { dismissExpired(); retry(); nav('/plans'); }}>
            Continue as guest
          </Button>
          <Button onClick={() => { dismissExpired(); nav('/signin?expired=1'); }}>Sign in again</Button>
        </>
      }
    >
      <p className="muted">{expired?.message ?? 'For your security, please sign in again.'} Nothing you saved has been lost.</p>
    </Dialog>
  );
}
