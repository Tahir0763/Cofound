import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleCheck, ClipboardCheck, MessageSquare, RotateCcw, TriangleExclamationPoint, Hourglass } from 'lucide-react';
import { Banner, Button, ButtonLink, Dialog, EmptyState, Field, PageHead, PlanStepper, DemoChip, ConfidenceTag } from '../ui/components';
import { api, ApiError } from '../lib/api';
import { pkr } from '../lib/format';
import { useToast } from '../state/toast';
import { usePlanCtx } from './PlanLayout';
import { ClaimList } from './AgentView';
import type { Plan } from '../lib/types';

/** S-09 Review and Approve (Approval Gate) — FR-07 / FR-09. */
export default function ApprovalGate() {
  const { plan, setPlan } = usePlanCtx();
  const nav = useNavigate();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [revise, setRevise] = useState(false);
  const [note, setNote] = useState('');
  const [revNote, setRevNote] = useState('');
  const [revErr, setRevErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stage = plan.pendingApproval;
  const s = plan.stages;
  const states = { market: s.market.status, business: s.business.status, finance: s.finance.status, pm: s.pm.status };
  const isMarket = stage === 'market';
  const nextAgent = isMarket ? 'Business Plan Agent' : 'Financial Projections Agent';
  const stageName = isMarket ? 'Market Research' : 'Business Plan';
  const working = (['market', 'business'] as const).find((a) => s[a].status === 'working');

  if (!stage) {
    return (
      <>
        <PageHead back={{ to: `/plans/${plan.id}/floor`, label: 'Back to Team Floor' }} title="Review and Approve" />
        <div className="card">
          {working ? (
            <EmptyState icon={<Hourglass />} title="Nothing to approve yet">
              The {working === 'market' ? 'Market Research' : 'Business Plan'} Agent is still working: {s[working].activity}. We’ll show it here when it’s ready.
            </EmptyState>
          ) : (
            <EmptyState icon={<ClipboardCheck />} title="No stage is waiting for approval" actions={<ButtonLink to={`/plans/${plan.id}/floor`}>Back to Team Floor</ButtonLink>}>
              {s.business.status === 'complete' ? 'You have approved both stages. The rest of the plan is built without further approvals.' : 'When a stage is ready, it appears here.'}
            </EmptyState>
          )}
        </div>
      </>
    );
  }

  const out = isMarket ? s.market.output! : s.business.output!;
  const sources = s.market.output?.sources ?? [];
  const low = out.claims.filter((c) => c.confidence === 'Low');

  const approve = async () => {
    setBusy(true);
    setSaveError(null);
    try {
      const r = await api.post<{ plan: Plan }>(`/plans/${plan.id}/stages/${stage}/approve`, { note });
      setPlan(r.plan);
      setConfirm(false);
      toast({ tone: 'success', message: `${isMarket ? 'Market research' : 'Business plan'} approved. The ${nextAgent} has started.` });
      nav(`/plans/${plan.id}/floor`);
    } catch (e) {
      setConfirm(false);
      setSaveError(e instanceof ApiError ? `${e.message} Nothing was approved.` : 'Couldn’t save your approval. Nothing was approved.');
    } finally {
      setBusy(false);
    }
  };

  const sendRevision = async () => {
    if (revNote.trim().length < 5) {
      setRevErr('Tell the agent what to change, in at least 5 characters.');
      return;
    }
    setBusy(true);
    try {
      const r = await api.post<{ plan: Plan }>(`/plans/${plan.id}/stages/${stage}/revise`, { note: revNote });
      setPlan(r.plan);
      setRevise(false);
      toast({ tone: 'info', message: `Revision requested. The ${isMarket ? 'Market Research' : 'Business Plan'} Agent is working on it.` });
      nav(`/plans/${plan.id}/floor`);
    } catch (e) {
      setRevErr(e instanceof ApiError ? (e.fields.note ?? e.message) : 'Couldn’t send. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        back={{ to: `/plans/${plan.id}/floor`, label: 'Back to Team Floor' }}
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Team Floor', to: `/plans/${plan.id}/floor` }, { label: 'Approval Gate' }]}
        title={`Review and Approve: ${stageName}`}
        hint={`Read the summary, check any claim, then approve to start the ${isMarket ? 'business plan' : 'financial projections'}.`}
      />
      <div className="stack" style={{ gap: 20 }}>
        <PlanStepper {...states} />
        {saveError && (
          <Banner tone="error" title="Couldn’t save your approval" actions={<Button size="sm" onClick={() => setConfirm(true)} icon={<RotateCcw aria-hidden="true" />}>Try again</Button>}>
            {saveError}
          </Banner>
        )}
        <div className="grid-main-side">
          <section className="card card-pad" style={{ padding: 28 }} aria-labelledby="sum-h">
            <div className="card card-quiet card-pad stack-sm" style={{ marginBottom: 20 }}>
              <div className="row">
                <h2 id="sum-h" style={{ fontSize: 18 }}>
                  Summary
                </h2>
                <span className="spacer" />
                {out.demo && <DemoChip />}
              </div>
              <p style={{ lineHeight: 1.65 }}>{out.summary}</p>
              <p className="small muted">
                Overall confidence: <ConfidenceTag level={out.overall.level} reason={out.overall.reason} />
              </p>
            </div>

            {!isMarket && s.business.output && (
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ marginBottom: 10 }}>Priced offerings</h3>
                <div className="offer-grid">
                  {s.business.output.offerings.map((o, i) => (
                    <div key={i} className="offer">
                      <b>{o.name}</b>
                      <span className="price">{pkr(o.pricePKR)}</span>
                      <span className="small muted">{o.unit}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h3 style={{ marginBottom: 4 }}>Claims to check</h3>
            <p className="small muted" style={{ marginBottom: 12 }}>
              <b>Source</b> links to where a claim comes from. <b>Model estimate</b> means no source was found — it’s the AI’s best guess.
            </p>
            <ClaimList claims={out.claims} sources={sources} plan={plan} from="review" />
          </section>

          <aside className="sticky-side">
            <section className="card card-accent card-pad stack" aria-labelledby="dec-h">
              <h2 id="dec-h">Your decision</h2>
              <p className="small muted">Approving lets the {nextAgent} start with these findings.</p>
              {low.length > 0 && (
                <p className="small row" style={{ alignItems: 'flex-start', gap: 8, color: 'var(--c-warning)', fontWeight: 600 }}>
                  <TriangleExclamationPoint aria-hidden="true" style={{ width: 18, flex: 'none' }} />
                  {low.length} claim{low.length > 1 ? 's have' : ' has'} low confidence: {low.map((c) => c.heading).join(', ')}.
                </p>
              )}
              <Button block size="lg" icon={<CircleCheck aria-hidden="true" />} onClick={() => setConfirm(true)}>
                Approve
              </Button>
              <Button
                block
                variant="secondary"
                icon={<MessageSquare aria-hidden="true" />}
                onClick={() => {
                  setRevErr('');
                  setRevise(true);
                }}
              >
                Request revision
              </Button>
            </section>
            <p className="small muted card card-quiet card-pad">Nothing is approved until you confirm. After approving, you can still change prices and costs in the Assumption Editor.</p>
          </aside>
        </div>
      </div>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Approve ${isMarket ? 'market research' : 'the business plan'}?`}
        icon={<CircleCheck aria-hidden="true" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button loading={busy} loadingText="Approving…" onClick={approve}>
              Approve and start {isMarket ? 'business plan' : 'projections'}
            </Button>
          </>
        }
      >
        <div className="stack" style={{ marginTop: 8 }}>
          <p className="muted">The {nextAgent} will start with these findings.</p>
          {low.length > 0 && (
            <Banner tone="warning">
              {low.length} claim{low.length > 1 ? 's have' : ' has'} low confidence: <b>{low.map((c) => c.heading).join(', ')}</b>.
            </Banner>
          )}
          <Field label={`Add a note for the ${nextAgent}`} optional hint='For example: "Focus on DHA and Gulberg".'>
            {(p) => <textarea className="textarea" rows={2} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} {...p} />}
          </Field>
          <p className="small muted">You can still edit assumptions later from the Team Floor.</p>
        </div>
      </Dialog>

      <Dialog
        open={revise}
        onClose={() => setRevise(false)}
        title="Request a revision"
        icon={<MessageSquare aria-hidden="true" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRevise(false)}>
              Cancel
            </Button>
            <Button loading={busy} loadingText="Sending…" onClick={sendRevision}>
              Send to agent
            </Button>
          </>
        }
      >
        <div className="stack" style={{ marginTop: 8 }}>
          <p className="muted">The agent will redo this stage with your note. Nothing moves on until you approve the new version.</p>
          <Field label="What should change?" required error={revErr || undefined}>
            {(p) => <textarea className="textarea" rows={3} maxLength={400} placeholder="e.g. Look at competitors in Johar Town too, and check prices on Foodpanda." value={revNote} onChange={(e) => { setRevNote(e.target.value); setRevErr(''); }} {...p} />}
          </Field>
        </div>
      </Dialog>
    </>
  );
}
