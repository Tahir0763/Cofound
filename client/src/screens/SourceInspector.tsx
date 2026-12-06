import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ExternalLink, Flag, Link2Off, SlidersHorizontal, CircleCheck, Info, TriangleExclamationPoint } from 'lucide-react';
import { Button, ButtonLink, EmptyState, PageHead } from '../ui/components';
import { agentById } from '../lib/agents';
import { api, ApiError } from '../lib/api';
import { useToast } from '../state/toast';
import { usePlanCtx } from './PlanLayout';
import type { AgentId, Claim, Confidence, Plan } from '../lib/types';

const LEVELS: { level: Confidence; meaning: string; Icon: typeof Info }[] = [
  { level: 'High', meaning: 'Backed by a source with specific, local evidence.', Icon: CircleCheck },
  { level: 'Moderate', meaning: 'Some evidence, but a small sample or not local.', Icon: Info },
  { level: 'Low', meaning: 'Little or no evidence. Check it before you rely on it.', Icon: TriangleExclamationPoint },
];

/** S-10 Sources and Confidence Inspector (UC-04, FR-06, FR-12). */
export default function SourceInspector() {
  const { plan, setPlan } = usePlanCtx();
  const { claimId } = useParams();
  const [params] = useSearchParams();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  let claim: Claim | undefined;
  let owner: AgentId = 'market';
  for (const a of ['market', 'business', 'finance'] as const) {
    const c = (plan.stages[a].output as { claims?: Claim[] } | null)?.claims?.find((x) => x.id === claimId);
    if (c) {
      claim = c;
      owner = a;
      break;
    }
  }
  const from = params.get('from');
  const back =
    from === 'report'
      ? { to: `/plans/${plan.id}/report`, label: 'Back to Report' }
      : from === 'agent'
        ? { to: `/plans/${plan.id}/agents/${owner}`, label: `Back to ${agentById(owner).name}` }
        : { to: `/plans/${plan.id}/review`, label: 'Back to Review and Approve' };

  if (!claim)
    return (
      <>
        <PageHead back={back} title="Sources and Confidence" />
        <div className="card">
          <EmptyState icon={<Link2Off />} tone="warning" title="This claim is no longer here" actions={<ButtonLink to={back.to}>{back.label}</ButtonLink>}>
            It may have changed after a revision.
          </EmptyState>
        </div>
      </>
    );

  const src = claim.sourceId ? plan.stages.market.output?.sources.find((s) => s.id === claim!.sourceId) : null;
  let validUrl = false;
  try {
    validUrl = !!src && ['http:', 'https:'].includes(new URL(src.url).protocol);
  } catch {
    validUrl = false;
  }

  const flag = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ plan: Plan; flagged: boolean }>(`/plans/${plan.id}/claims/${claim!.id}/flag`);
      setPlan(r.plan);
      toast({ tone: 'success', message: r.flagged ? 'Claim flagged. It’s marked in the review and the report.' : 'Flag removed.' });
    } catch (e) {
      toast({ tone: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t flag the claim. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        back={back}
        crumbs={[{ label: 'My Plans', to: '/plans' }, { label: plan.title, to: `/plans/${plan.id}/floor` }, { label: 'Approval Gate', to: `/plans/${plan.id}/review` }, { label: 'Sources and Confidence' }]}
        title="Sources and Confidence"
        hint="See where a claim comes from and how sure the team is about it."
      />
      <div className="stack" style={{ maxWidth: 1040 }}>
        <section className="card card-quiet card-pad stack-sm">
          <span className="micro muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Claim · {claim.heading}
          </span>
          <p style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.45 }}>“{claim.text}”</p>
          <span className="small muted">Found by the {agentById(owner).name}</span>
        </section>

        <div className="grid-2">
          <section className="card card-pad stack-sm" aria-labelledby="src-h">
            <h2 id="src-h" style={{ fontSize: 18 }}>
              Where it comes from
            </h2>
            {src ? (
              validUrl ? (
                <>
                  <b>{src.title}</b>
                  <span className="small muted">Checked {new Date(src.checkedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · opens in your web browser</span>
                  <a className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 8 }} href={src.url} target="_blank" rel="noreferrer">
                    <ExternalLink aria-hidden="true" /> <span>Open source</span>
                  </a>
                </>
              ) : (
                <>
                  <b>{src.title}</b>
                  <p className="small" style={{ color: 'var(--c-error)' }}>
                    This source link is unavailable. The claim stays labelled so you can flag it.
                  </p>
                </>
              )
            ) : (
              <>
                <span className="badge-btn badge-estimate" style={{ alignSelf: 'flex-start', cursor: 'default' }}>
                  Model estimate
                </span>
                <p>No source was found for this claim. It is the AI’s best guess, based on similar businesses.</p>
                <p className="small muted">Check it with a real supplier, competitor or customer before you show the plan to a mentor.</p>
              </>
            )}
          </section>

          <section className="card card-pad stack-sm" aria-labelledby="conf-h">
            <h2 id="conf-h" style={{ fontSize: 18 }}>
              How sure are we?
            </h2>
            <div className="row" role="list" aria-label="Confidence scale">
              {LEVELS.map((l) => (
                <span
                  key={l.level}
                  role="listitem"
                  aria-current={l.level === claim!.confidence ? 'true' : undefined}
                  className={`chip ${l.level === claim!.confidence ? `conf-${l.level}` : 'chip-neutral'}`}
                  style={l.level === claim!.confidence ? { height: 34, border: '2px solid currentColor', background: '#fff', fontSize: 14 } : { height: 34, opacity: 0.7, fontSize: 14 }}
                >
                  <l.Icon aria-hidden="true" />
                  {l.level}
                  {l.level === claim!.confidence && <span className="sr-only"> (this claim)</span>}
                </span>
              ))}
            </div>
            <p>
              <b>Reason:</b> {claim.reason}
            </p>
            <p className="small muted">{LEVELS.find((l) => l.level === claim!.confidence)?.meaning} Confidence shows how much evidence supports a claim — it is not a promise that the claim is true.</p>
          </section>
        </div>

        <div className="row-wrap">
          <Button variant="secondary" loading={busy} icon={<Flag aria-hidden="true" />} onClick={flag} aria-pressed={!!claim.flagged}>
            {claim.flagged ? 'Remove flag' : 'Flag this claim'}
          </Button>
          {plan.assumptions ? (
            <ButtonLink to={`/plans/${plan.id}/assumptions`} variant="secondary" icon={<SlidersHorizontal aria-hidden="true" />}>
              Edit related assumption
            </ButtonLink>
          ) : (
            <span className="small muted">You can edit numbers once the Financial Projections Agent has run.</span>
          )}
        </div>
      </div>
    </>
  );
}
