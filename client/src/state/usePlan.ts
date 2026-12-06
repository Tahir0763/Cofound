import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import type { Plan, PlanStatus } from '../lib/types';
import { useSession } from './session';

const ANNOUNCE: Partial<Record<PlanStatus, string>> = {
  awaiting_approval: 'A stage is ready for your review.',
  needs_decision: 'Your teammates disagree on a number. Your decision is needed.',
  complete: 'Your report is ready.',
  error: 'An agent stopped. Your approved work is safe.',
};

/**
 * Loads one plan and keeps it live: polls every 1.2 s while any agent is working, so the Team Floor
 * updates without a refresh. Sends a native notification when the plan needs the founder and the tab is hidden.
 */
export function usePlan(id: string | undefined) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const prevStatus = useRef<PlanStatus | null>(null);
  const { settings } = useSession();

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const r = await api.get<{ plan: Plan }>(`/plans/${id}`);
      setPlan(r.plan);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'UNKNOWN', 'Couldn’t load this plan. Try again.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setPlan(null);
    void load();
  }, [load]);

  const working = !!plan && Object.values(plan.stages).some((s) => s.status === 'working');
  // Fast refresh while an agent works; a slow one while the plan is unfinished, so changes made in another
  // window (or a second device) still reach this screen.
  const unfinished = !!plan && plan.consentAt !== null && plan.status !== 'complete';
  useEffect(() => {
    if (!working && !unfinished) return;
    const t = setInterval(load, working ? 1200 : 5000);
    return () => clearInterval(t);
  }, [working, unfinished, load]);

  useEffect(() => {
    if (!plan) return;
    const prev = prevStatus.current;
    prevStatus.current = plan.status;
    if (!prev || prev === plan.status) return;
    const msg = ANNOUNCE[plan.status];
    if (msg && settings.notifications && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(`CoFound · ${plan.title}`, { body: msg, tag: plan.id });
    }
  }, [plan, settings.notifications]);

  return { plan, setPlan, error, loading, reload: load };
}
