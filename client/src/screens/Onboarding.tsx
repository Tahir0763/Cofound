import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Hourglass, Info, Lock, Rocket, TriangleExclamationPoint } from 'lucide-react';
import { Button, Logo } from '../ui/components';
import { AGENTS } from '../lib/agents';
import { useSession } from '../state/session';

const STEPS = 4;

/** S-02 Onboarding: meet the four AI teammates (FR-01). Back, Next and Skip; arrow keys also work. */
export default function Onboarding() {
  const [step, setStep] = useState(0);
  const nav = useNavigate();
  const { updateSettings } = useSession();

  const finish = async () => {
    try {
      await updateSettings({ onboardingDone: true });
    } catch {
      /* not critical: the tour simply shows again next time */
    }
    nav('/plans', { replace: true });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') setStep((s) => Math.min(STEPS - 1, s + 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.getElementById('onboard-title')?.focus();
  }, [step]);

  return (
    <div className="onboard">
      <div className="onboard-top">
        <span className="row">
          <Logo />
          <b style={{ fontSize: 20, letterSpacing: '-0.03em' }}>CoFound</b>
        </span>
        {step < STEPS - 1 && (
          <Button variant="text" onClick={finish}>
            Skip the tour
          </Button>
        )}
      </div>

      <section className="onboard-body" aria-live="polite">
        <p className="muted small" style={{ fontWeight: 600 }}>
          Step {step + 1} of {STEPS}
        </p>

        {step === 0 && (
          <>
            <h1 id="onboard-title" tabIndex={-1}>Turn a rough idea into a plan you can check</h1>
            <p className="lead">
              Describe your business idea in your own words. Four AI teammates research the market, write the business plan and work out the numbers in PKR —
              and you approve each stage before the next one starts.
            </p>
            <div className="grid-3" style={{ marginTop: 32, maxWidth: 900, width: '100%' }}>
              {[
                ['About 1 minute', 'to describe your idea. No AI set-up, no prompts.'],
                ['2 approvals', 'so a wrong early assumption never spreads into your numbers.'],
                ['1 report', 'with sources, confidence and a PDF or Word download.'],
              ].map(([a, b]) => (
                <div key={a} className="card card-pad" style={{ textAlign: 'left' }}>
                  <p style={{ fontSize: 22, fontWeight: 750 }}>{a}</p>
                  <p className="muted">{b}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1 id="onboard-title" tabIndex={-1}>Meet your four AI teammates</h1>
            <p className="lead">They work together on your plan. You stay in charge.</p>
            <div className="grid-4" style={{ marginTop: 28, maxWidth: 1100, width: '100%' }}>
              {AGENTS.map((a) => (
                <div key={a.id} className="card agent-card">
                  <span className={`agent-dot lg agent-${a.id}`}>
                    <a.Icon aria-hidden="true" />
                  </span>
                  <h3>{a.name}</h3>
                  <p>{a.does}</p>
                </div>
              ))}
            </div>
            <div className="banner banner-info" style={{ marginTop: 20, maxWidth: 720 }}>
              <Info aria-hidden="true" />
              <span>You approve each stage before the next one starts. Nothing is final until you say so.</span>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 id="onboard-title" tabIndex={-1}>You approve before anything moves on</h1>
            <p className="lead">The Business Plan Agent never uses research you haven’t approved, and the numbers never use a plan you haven’t approved.</p>
            <div className="gate-flow" aria-label="Workflow: market research, approval 1, business plan, approval 2, financial projections, report">
              <div className="gate-node">1 Market research</div>
              <ArrowRight className="gate-arrow" aria-hidden="true" />
              <div className="gate-node gate">
                <Hourglass aria-hidden="true" /> You approve
              </div>
              <ArrowRight className="gate-arrow" aria-hidden="true" />
              <div className="gate-node">2 Business plan</div>
              <ArrowRight className="gate-arrow" aria-hidden="true" />
              <div className="gate-node gate">
                <Hourglass aria-hidden="true" /> You approve
              </div>
              <ArrowRight className="gate-arrow" aria-hidden="true" />
              <div className="gate-node">3 Financial projections</div>
              <ArrowRight className="gate-arrow" aria-hidden="true" />
              <div className="gate-node">Report</div>
            </div>
            <p className="muted" style={{ marginTop: 20, maxWidth: 640 }}>
              Not happy with a stage? Choose <b>Request revision</b> and tell the agent what to change. When the numbers are ready you can change any price or cost in the Assumption Editor.
            </p>
          </>
        )}

        {step === 3 && (
          <>
            <h1 id="onboard-title" tabIndex={-1}>Check before you trust</h1>
            <p className="lead">Every claim shows where it came from and how sure the agent is, in plain words.</p>
            <div className="grid-3" style={{ marginTop: 28, maxWidth: 1000, width: '100%', textAlign: 'left' }}>
              <div className="card card-pad stack-sm">
                <span className="badge-btn badge-source" style={{ alignSelf: 'flex-start' }}>
                  <ExternalLink aria-hidden="true" /> Source
                </span>
                <b>Linked to a web page</b>
                <span className="muted small">Open it to check the fact yourself.</span>
              </div>
              <div className="card card-pad stack-sm">
                <span className="badge-btn badge-estimate" style={{ alignSelf: 'flex-start' }}>
                  Model estimate
                </span>
                <b>No source was found</b>
                <span className="muted small">The AI’s best guess. Check it before showing a mentor.</span>
              </div>
              <div className="card card-pad stack-sm">
                <span className="conf conf-Low">
                  <TriangleExclamationPoint aria-hidden="true" /> Low confidence
                </span>
                <b>How sure the agent is</b>
                <span className="muted small">High, Moderate or Low — always with a one-line reason.</span>
              </div>
            </div>
            <div className="banner banner-info" style={{ marginTop: 20, maxWidth: 760, textAlign: 'left' }}>
              <Lock aria-hidden="true" />
              <span>
                Your idea is only sent to the AI service after you press <b>Allow and Start</b>. You’ll see exactly what is sent first.
              </span>
            </div>
          </>
        )}
      </section>

      <footer className="onboard-foot">
        <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          Back
        </Button>
        <div className="dots" aria-hidden="true">
          {Array.from({ length: STEPS }).map((_, i) => (
            <span key={i} data-active={i === step} />
          ))}
        </div>
        {step < STEPS - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} icon={<ArrowRight aria-hidden="true" />}>
            Next
          </Button>
        ) : (
          <Button onClick={finish} icon={<Rocket aria-hidden="true" />}>
            Start planning
          </Button>
        )}
      </footer>
    </div>
  );
}
