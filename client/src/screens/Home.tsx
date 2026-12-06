import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, FileDown, FolderOpen, Pencil, Plus, RotateCcw, Search, SearchX, ServerCrash, Trash, Lightbulb, Hourglass, Sparkles, FileCheck } from 'lucide-react';
import { Button, ButtonLink, Dialog, EmptyState, Field, Menu, PageHead, PlanChip, Skeleton } from '../ui/components';
import { api, ApiError } from '../lib/api';
import type { PlanSummary } from '../lib/types';
import { whenEdited } from '../lib/format';
import { useToast } from '../state/toast';
import { useSession } from '../state/session';

/** Where a plan row opens, by status (changed after the Phase 3 user check: Complete → Report). */
export function planHref(p: PlanSummary) {
  switch (p.status) {
    case 'draft':
      return `/plans/${p.id}/idea`;
    case 'awaiting_approval':
      return `/plans/${p.id}/review`;
    case 'needs_decision':
      return `/plans/${p.id}/assumptions`;
    case 'complete':
      return `/plans/${p.id}/report`;
    default:
      return `/plans/${p.id}/floor`;
  }
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** S-04 Home / My Plans. */
export default function Home() {
  const [plans, setPlans] = useState<PlanSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [toDelete, setToDelete] = useState<PlanSummary | null>(null);
  const [toRename, setToRename] = useState<PlanSummary | null>(null);
  const [newName, setNewName] = useState('');
  const [renameErr, setRenameErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const nav = useNavigate();
  const { user, refreshCount } = useSession();

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await api.get<{ plans: PlanSummary[]; total: number }>('/plans');
      setPlans(r.plans);
      setTotal(r.total);
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'OFFLINE' ? e.message : 'Couldn’t load your plans. Your saved plans are not deleted.');
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  // Keep statuses fresh while agents are working elsewhere.
  useEffect(() => {
    if (!plans?.some((p) => p.status === 'working')) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [plans, load]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!plans || !s) return plans;
    return plans.filter((p) => `${p.title} ${p.stageLabel} ${p.status.replace('_', ' ')} ${p.city}`.toLowerCase().includes(s));
  }, [plans, q]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const p = toDelete;
    setBusy(true);
    try {
      await api.del(`/plans/${p.id}`);
      setToDelete(null);
      setPlans((ps) => ps?.filter((x) => x.id !== p.id) ?? null);
      setTotal((t) => t - 1);
      void refreshCount();
      toast({
        tone: 'success',
        message: `“${p.title}” was deleted.`,
        action: {
          label: 'Undo',
          onClick: async () => {
            await api.post(`/plans/${p.id}/restore`);
            toast({ tone: 'success', message: `“${p.title}” is back.` });
            void load();
            void refreshCount();
          },
        },
      });
    } catch (e) {
      toast({ tone: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t delete the plan. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  const saveRename = async () => {
    if (!toRename) return;
    if (newName.trim().length < 3) {
      setRenameErr('Plan names need at least 3 characters.');
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/plans/${toRename.id}`, { title: newName });
      setToRename(null);
      toast({ tone: 'success', message: 'Plan renamed.' });
      void load();
    } catch (e) {
      setRenameErr(e instanceof ApiError ? (e.fields.title ?? e.message) : 'Couldn’t rename. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        title="My Plans"
        hint={`${greeting()}${user && !user.isGuest && user.name ? `, ${user.name.split(' ')[0]}` : ''}. Open a plan to continue, or start a new one.`}
        actions={user?.isGuest ? <Link to="/signin">Sign in to keep plans on every device</Link> : undefined}
      />

      {plans && plans.length > 0 && (
        <section className="stats" aria-label="Your plans at a glance">
          {[
            { l: 'All plans', v: total, Icon: FolderOpen, bg: 'var(--grad-brand)' },
            { l: 'Waiting for you', v: plans.filter((p) => p.status === 'awaiting_approval' || p.status === 'needs_decision').length, Icon: Hourglass, bg: 'linear-gradient(135deg,#d97706,#c2560c)' },
            { l: 'Agents working', v: plans.filter((p) => p.status === 'working').length, Icon: Sparkles, bg: 'linear-gradient(135deg,#2563eb,#1d62d6)' },
            { l: 'Reports ready', v: plans.filter((p) => p.status === 'complete').length, Icon: FileCheck, bg: 'linear-gradient(135deg,#0d9488,#0b7a76)' },
          ].map((x) => (
            <div key={x.l} className="stat">
              <span className="ico" style={{ background: x.bg }} aria-hidden="true">
                <x.Icon />
              </span>
              <span className="stack-sm" style={{ gap: 0 }}>
                <span className="v">{x.v}</span>
                <span className="l">{x.l}</span>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="home-actions" aria-label="Quick actions">
        <div className="card hero-card">
          <div className="stack-sm" style={{ flex: 1, position: 'relative', zIndex: 1 }}>
            <span className="eyebrow">Your AI planning team</span>
            <h2>Turn your next idea into a plan</h2>
            <p className="muted">Describe it in your own words. Four AI teammates research the market, price your offer and work out the numbers in PKR — you approve every step.</p>
          </div>
          <ButtonLink to="/plans/new" size="lg" icon={<Plus aria-hidden="true" />} className="hero-cta">
            New Plan
          </ButtonLink>
        </div>
        <Link to="/settings?tab=help" className="card card-pad card-interactive stack-sm" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span className="row">
            <BookOpen aria-hidden="true" style={{ color: 'var(--c-primary)' }} />
            <h2 style={{ fontSize: 18 }}>Help and guide</h2>
          </span>
          <p className="muted small">What “confidence”, “model estimate” and “break-even” mean, and how to replay the tour.</p>
        </Link>
      </section>

      <section aria-labelledby="plans-h" className="card" style={{ overflow: 'visible' }}>
        <div className="row-wrap" style={{ padding: '20px 24px' }}>
          <h2 id="plans-h">Your plans {plans && <span className="muted">({total})</span>}</h2>
          <span className="spacer" />
          {plans && plans.length > 0 && (
            <div style={{ width: 360, maxWidth: '100%' }} role="search">
              <label htmlFor="plan-search" className="sr-only">
                Search plans
              </label>
              <div className="input-group">
                <Search aria-hidden="true" style={{ position: 'absolute', left: 14, top: 13, width: 18, height: 18, color: 'var(--c-text-muted)' }} />
                <input id="plan-search" className="input" style={{ paddingLeft: 42 }} type="search" placeholder="Search plans by name, idea or stage" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        {error ? (
          <EmptyState
            icon={<ServerCrash />}
            tone="error"
            title="Couldn’t load your plans"
            actions={
              <Button onClick={() => { setPlans(null); void load(); }} icon={<RotateCcw aria-hidden="true" />}>
                Try again
              </Button>
            }
          >
            {error}
          </EmptyState>
        ) : !plans ? (
          <div role="status" aria-label="Loading your plans" style={{ padding: '0 24px 24px' }} className="stack">
            <p className="loading-line">
              <span className="spinner" style={{ color: 'var(--c-primary)' }} aria-hidden="true" /> Loading your plans…
            </p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="row" style={{ gap: 24 }}>
                <Skeleton h={18} w="32%" />
                <Skeleton h={18} w="22%" />
                <Skeleton h={28} w={140} r={999} />
                <Skeleton h={18} w="14%" />
              </div>
            ))}
          </div>
        ) : plans.length === 0 ? (
          <EmptyState
            icon={<Lightbulb />}
            title="No plans yet"
            actions={
              <ButtonLink to="/plans/new" icon={<Plus aria-hidden="true" />}>
                New Plan
              </ButtonLink>
            }
          >
            Start your first plan — it takes about a minute to describe your idea. Nothing is sent to AI until you agree.
          </EmptyState>
        ) : shown && shown.length === 0 ? (
          <EmptyState
            icon={<SearchX />}
            title={`No plans match “${q}”`}
            actions={
              <>
                <Button variant="secondary" onClick={() => setQ('')}>
                  Clear search
                </Button>
                <ButtonLink to="/plans/new" icon={<Plus aria-hidden="true" />}>
                  New Plan
                </ButtonLink>
              </>
            }
          >
            Check the spelling or start a new plan.
          </EmptyState>
        ) : (
          <table className="table">
            <caption className="sr-only">Your plans. Select a row to open the plan at its current stage.</caption>
            <thead>
              <tr>
                <th scope="col">Plan</th>
                <th scope="col">Stage</th>
                <th scope="col">Status</th>
                <th scope="col">Last edited</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown!.map((p) => (
                <tr key={p.id} className="clickable" onClick={() => nav(planHref(p))}>
                  <td>
                    <Link to={planHref(p)} className="plan-title" style={{ color: 'var(--c-text)', textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>
                      {p.title}
                    </Link>
                    <div className="plan-sub">{p.city || 'City not set'}</div>
                  </td>
                  <td className="muted">{p.stageLabel}</td>
                  <td>
                    <PlanChip status={p.status} />
                  </td>
                  <td className="muted num">{whenEdited(p.updatedAt)}</td>
                  <td className="right" style={{ width: 64 }}>
                    <Menu
                      label={`More actions for ${p.title}`}
                      items={[
                        { label: 'Open', icon: <FolderOpen aria-hidden="true" />, onSelect: () => nav(planHref(p)) },
                        ...(p.status === 'complete'
                          ? [{ label: 'Download PDF', icon: <FileDown aria-hidden="true" />, onSelect: () => nav(`/plans/${p.id}/download?format=pdf`) }]
                          : []),
                        {
                          label: 'Rename',
                          icon: <Pencil aria-hidden="true" />,
                          onSelect: () => {
                            setNewName(p.title);
                            setRenameErr('');
                            setToRename(p);
                          },
                        },
                        { label: 'Delete', icon: <Trash aria-hidden="true" />, danger: true, onSelect: () => setToDelete(p) },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <Dialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={`Delete “${toDelete?.title}”?`}
        icon={<Trash aria-hidden="true" />}
        tone="danger"
        actions={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              Keep plan
            </Button>
            <Button variant="danger" loading={busy} loadingText="Deleting…" onClick={confirmDelete}>
              Delete plan
            </Button>
          </>
        }
      >
        <p className="muted">The plan, its research and its report will be removed. You can undo this for a few seconds after deleting.</p>
      </Dialog>

      <Dialog
        open={!!toRename}
        onClose={() => setToRename(null)}
        title="Rename plan"
        icon={<Pencil aria-hidden="true" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => setToRename(null)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={saveRename}>
              Save name
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void saveRename();
          }}
          style={{ marginTop: 12 }}
        >
          <Field label="Plan name" error={renameErr}>
            {(p) => <input className="input" value={newName} maxLength={70} onChange={(e) => setNewName(e.target.value)} {...p} />}
          </Field>
        </form>
      </Dialog>
    </>
  );
}
