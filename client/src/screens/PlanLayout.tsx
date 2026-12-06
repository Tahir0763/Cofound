import { Navigate, Outlet, useOutletContext, useParams, useLocation } from 'react-router-dom';
import { FileQuestion, RotateCcw, ServerCrash } from 'lucide-react';
import { AppShell } from '../layout/AppShell';
import { usePlan } from '../state/usePlan';
import { Button, ButtonLink, EmptyState, Skeleton } from '../ui/components';
import type { Plan } from '../lib/types';
import { planHref } from './Home';

interface PlanCtx {
  plan: Plan;
  setPlan: (p: Plan) => void;
  reload: () => Promise<void>;
}
export const usePlanCtx = () => useOutletContext<PlanCtx>();

/** Loads one plan for every /plans/:id/* screen and keeps it live while agents work. */
export default function PlanLayout() {
  const { id } = useParams();
  const loc = useLocation();
  const { plan, setPlan, error, loading, reload } = usePlan(id);

  if (loading && !plan)
    return (
      <AppShell>
        <div className="stack" role="status" aria-label="Loading your plan">
          <Skeleton h={14} w={260} />
          <Skeleton h={34} w={380} />
          <div className="grid-main-side" style={{ marginTop: 16 }}>
            <Skeleton h={420} r={16} />
            <Skeleton h={260} r={16} />
          </div>
        </div>
      </AppShell>
    );

  if (error && !plan)
    return (
      <AppShell>
        {error.status === 404 ? (
          <EmptyState icon={<FileQuestion />} tone="warning" title="We couldn’t find this plan" actions={<ButtonLink to="/plans">Back to My Plans</ButtonLink>}>
            It may have been deleted, or the link is wrong.
          </EmptyState>
        ) : (
          <EmptyState
            icon={<ServerCrash />}
            tone="error"
            title="Couldn’t open this plan"
            actions={
              <Button onClick={() => void reload()} icon={<RotateCcw aria-hidden="true" />}>
                Try again
              </Button>
            }
          >
            {error.message}
          </EmptyState>
        )}
      </AppShell>
    );

  if (!plan) return null;
  if (loc.pathname.replace(/\/$/, '') === `/plans/${plan.id}`) return <Navigate to={planHref(plan)} replace />;
  // A draft has no Team Floor yet.
  if (!plan.consentAt && !/\/(idea|consent)$/.test(loc.pathname)) return <Navigate to={`/plans/${plan.id}/idea`} replace />;

  return (
    <AppShell plan={plan.consentAt ? plan : null}>
      <Outlet context={{ plan, setPlan, reload } satisfies PlanCtx} />
    </AppShell>
  );
}
