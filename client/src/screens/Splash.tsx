import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleCheck, CircleX, LoaderCircle, RotateCcw } from 'lucide-react';
import { Button, Logo } from '../ui/components';
import { useSession } from '../state/session';

/** S-01 Splash and start-up status. Returning users go straight to Home; first launch goes to Onboarding. */
export default function Splash({ embedded }: { embedded?: boolean }) {
  const { phase, steps, error, retry, settings, health } = useSession();
  const nav = useNavigate();
  const next = settings.onboardingDone ? '/plans' : '/welcome';

  useEffect(() => {
    if (phase === 'ready' && !embedded && settings.onboardingDone) {
      const t = setTimeout(() => nav(next, { replace: true }), 700);
      return () => clearTimeout(t);
    }
  }, [phase, embedded, settings.onboardingDone, nav, next]);

  const item = (state: boolean | null, okText: string, badText: string, waitText: string) => (
    <li>
      {state === null ? (
        <LoaderCircle className="wait spin-slow" aria-hidden="true" />
      ) : state ? (
        <CircleCheck className="ok" aria-hidden="true" />
      ) : (
        <CircleX className="bad" aria-hidden="true" />
      )}
      <span>{state === null ? waitText : state ? okText : badText}</span>
    </li>
  );

  return (
    <div className="splash">
      <div className="splash-card">
        <Logo size={72} />
        <h1 style={{ fontSize: 'var(--fs-display)' }}>CoFound</h1>
        <p className="tagline">Your AI teammates for startup planning</p>
        <div className="progress" style={{ alignSelf: 'stretch' }} aria-hidden="true">
          <span style={{ width: phase === 'ready' ? '100%' : phase === 'error' ? '100%' : '55%', background: phase === 'error' ? 'var(--c-error)' : undefined }} />
        </div>
        <ul className="checklist" aria-live="polite" aria-label="Start-up status">
          {item(steps.plans === null ? (phase === 'error' ? false : null) : true, `Saved plans found (${steps.plans ?? 0})`, 'Couldn’t open your saved plans', 'Looking for your saved plans…')}
          {item(
            steps.ai,
            health?.ai.mode === 'gemini' ? 'AI service reachable (Google Gemini)' : 'Demo mode: sample AI results',
            'CoFound server not reachable',
            'Checking the AI service…',
          )}
          {item(phase === 'ready' ? true : phase === 'error' ? false : null, 'Ready', 'Couldn’t start', 'Getting ready…')}
        </ul>
        {phase === 'error' ? (
          <>
            <p className="field-error" role="alert" style={{ justifyContent: 'center' }}>
              {error ?? 'Couldn’t start. Try again.'}
            </p>
            <Button onClick={retry} icon={<RotateCcw aria-hidden="true" />}>
              Try again
            </Button>
          </>
        ) : (
          !embedded && (
            <Button size="lg" disabled={phase !== 'ready'} onClick={() => nav(next, { replace: true })}>
              Continue
            </Button>
          )
        )}
      </div>
    </div>
  );
}
