import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleExclamationPoint,
  Ellipsis,
  Hourglass,
  Info,
  LoaderCircle,
  TriangleExclamationPoint,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import type { Claim, Confidence, PlanStatus, Source, StageStatus } from '../lib/types';
import { STATUS_TEXT } from '../lib/agents';

/* ------------------------------- Logo ------------------------------- */
/** Four desks in a 2×2 grid — one lit: "your AI teammates, you in charge". Original mark. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="cf-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B4CF0" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#cf-logo)" />
      <rect x="7" y="7" width="8" height="8" rx="2.5" fill="#fff" />
      <rect x="17" y="7" width="8" height="8" rx="2.5" fill="#fff" opacity=".55" />
      <rect x="7" y="17" width="8" height="8" rx="2.5" fill="#fff" opacity=".55" />
      <rect x="17" y="17" width="8" height="8" rx="2.5" fill="#F59E0B" />
    </svg>
  );
}

/* ------------------------------ Button ------------------------------ */
type Variant = 'primary' | 'secondary' | 'text' | 'danger' | 'ghost';
export function Button({
  variant = 'primary',
  size,
  loading,
  loadingText,
  block,
  icon,
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: 'sm' | 'lg';
  loading?: boolean;
  loadingText?: string;
  block?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      className={`btn btn-${variant} ${size ? `btn-${size}` : ''} ${block ? 'btn-block' : ''} ${className}`}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

export function ButtonLink({ to, variant = 'primary', size, icon, children, className = '' }: { to: string; variant?: Variant; size?: 'sm' | 'lg'; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`btn btn-${variant} ${size ? `btn-${size}` : ''} ${className}`}>
      {icon}
      <span>{children}</span>
    </Link>
  );
}

/* ------------------------------ Fields ------------------------------ */
export function Field({
  label,
  hint,
  error,
  required,
  optional,
  children,
  id,
  counter,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined; 'aria-required'?: boolean }) => ReactNode;
  id?: string;
  counter?: ReactNode;
}) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className="field">
      <label className="field-label" htmlFor={fid}>
        {label}
        {required && <span className="req">Required</span>}
        {optional && <span className="req">Optional</span>}
      </label>
      {children({ id: fid, 'aria-invalid': !!error, 'aria-describedby': [errId, hintId].filter(Boolean).join(' ') || undefined, 'aria-required': required || undefined })}
      {error ? (
        <p className="field-error" id={errId} role="alert">
          <CircleExclamationPoint aria-hidden="true" />
          {error}
        </p>
      ) : (
        (hint || counter) && (
          <div className="row" style={{ alignItems: 'flex-start' }}>
            {hint && (
              <p className="field-hint" id={hintId}>
                {hint}
              </p>
            )}
            {counter && <span className="counter spacer">{counter}</span>}
          </div>
        )
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; id?: string }) {
  const auto = useId();
  return (
    <label className="toggle" htmlFor={id ?? auto}>
      <span className="spacer stack-sm" style={{ gap: 2 }}>
        <b style={{ fontWeight: 600 }}>{label}</b>
        {description && <span className="small muted">{description}</span>}
      </span>
      <input id={id ?? auto} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true" />
      <span className="state" aria-hidden="true">{checked ? 'On' : 'Off'}</span>
    </label>
  );
}

/* ------------------------------ Chips ------------------------------ */
const STAGE_TONE: Record<StageStatus, string> = {
  not_started: 'neutral',
  working: 'info',
  awaiting_approval: 'warning',
  complete: 'success',
  error: 'error',
};
export function StatusIcon({ status }: { status: StageStatus }) {
  if (status === 'working') return <LoaderCircle className="spin-slow" aria-hidden="true" />;
  if (status === 'awaiting_approval') return <Hourglass aria-hidden="true" />;
  if (status === 'complete') return <CircleCheck aria-hidden="true" />;
  if (status === 'error') return <TriangleExclamationPoint aria-hidden="true" />;
  return <CircleDashed aria-hidden="true" />;
}
export function StageChip({ status, label }: { status: StageStatus; label?: string }) {
  return (
    <span className={`chip chip-${STAGE_TONE[status]}`}>
      <StatusIcon status={status} />
      {label ?? STATUS_TEXT[status]}
    </span>
  );
}

const PLAN_STATUS: Record<PlanStatus, { text: string; stage: StageStatus }> = {
  draft: { text: 'Draft', stage: 'not_started' },
  working: { text: 'Agents working', stage: 'working' },
  awaiting_approval: { text: 'Awaiting approval', stage: 'awaiting_approval' },
  needs_decision: { text: 'Needs your decision', stage: 'awaiting_approval' },
  complete: { text: 'Complete', stage: 'complete' },
  error: { text: 'Agent stopped', stage: 'error' },
};
export function PlanChip({ status }: { status: PlanStatus }) {
  const s = PLAN_STATUS[status];
  return <StageChip status={s.stage} label={s.text} />;
}

export function DemoChip() {
  return (
    <span className="chip chip-demo" title="No Gemini API key is set, so the agents show sample data. Add a key on the server to run real research.">
      <Sparkles aria-hidden="true" /> Demo data
    </span>
  );
}

export function ConfidenceTag({ level, reason }: { level: Confidence; reason?: string }) {
  const Icon = level === 'High' ? CircleCheck : level === 'Moderate' ? Info : TriangleExclamationPoint;
  return (
    <span>
      <span className={`conf conf-${level}`}>
        <Icon aria-hidden="true" />
        {level}
      </span>
      {reason && <span> — {reason}</span>}
    </span>
  );
}

export function SourceBadge({ claim, sources, to }: { claim: Claim; sources: Source[]; to: string }) {
  const src = claim.sourceId ? sources.find((s) => s.id === claim.sourceId) : null;
  return src ? (
    <Link to={to} className="badge-btn badge-source" aria-label={`Source: ${src.title}. Open details`}>
      <ExternalLink aria-hidden="true" /> Source
    </Link>
  ) : (
    <Link to={to} className="badge-btn badge-estimate" aria-label="Model estimate: no source found. Open details">
      Model estimate
    </Link>
  );
}

/* ------------------------------ Banner ------------------------------ */
export function Banner({ tone, title, children, actions, icon }: { tone: 'info' | 'warning' | 'error' | 'success'; title?: ReactNode; children?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'error' ? CircleExclamationPoint : tone === 'warning' ? TriangleExclamationPoint : Info;
  return (
    <div className={`banner banner-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {icon ?? <Icon aria-hidden="true" />}
      <div className="stack-sm" style={{ gap: 2 }}>
        {title && <p className="banner-title">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

/* --------------------------- Empty / loading --------------------------- */
export function EmptyState({ icon, tone, title, children, actions }: { icon: ReactNode; tone?: 'error' | 'warning'; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="empty">
      <div className={`empty-icon ${tone ?? ''}`} aria-hidden="true">
        {icon}
      </div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function Skeleton({ h = 16, w = '100%', r }: { h?: number; w?: number | string; r?: number }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} aria-hidden="true" />;
}

export function LoadingLine({ children }: { children: ReactNode }) {
  return (
    <p className="loading-line" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" style={{ color: 'var(--c-primary)' }} />
      {children}
    </p>
  );
}

/* ------------------------------ Dialog ------------------------------ */
export function Dialog({ open, onClose, title, icon, tone, children, actions, labelledBy }: { open: boolean; onClose: () => void; title: string; icon?: ReactNode; tone?: 'danger' | 'warning'; children?: ReactNode; actions?: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const auto = useId();
  const titleId = labelledBy ?? `${auto}-t`;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') ?? []).filter((x) => !x.hasAttribute('disabled'));
    // Focus the first form control, else the last (safest = cancel is first, so prefer the first input).
    setTimeout(() => (el?.querySelector<HTMLElement>('input, textarea') ?? focusables()[0])?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        {icon && <div className={`dialog-icon ${tone ?? ''}`}>{icon}</div>}
        <h2 id={titleId}>{title}</h2>
        {children}
        {actions && <div className="dialog-actions">{actions}</div>}
      </div>
    </div>
  );
}

/* ------------------------------ Menu ------------------------------ */
export function Menu({ label, items }: { label: string; items: { label: string; icon?: ReactNode; danger?: boolean; onSelect: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('.menu button')?.focus(), 10);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button className="btn btn-ghost btn-icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Ellipsis aria-hidden="true" />
      </button>
      {open && (
        <div className="menu" role="menu">
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              className={it.danger ? 'danger' : ''}
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
            >
              {it.icon}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------- Page header ---------------------------- */
export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="You are here" className="crumbs">
      {items.map((it, i) => (
        <span key={i} className="row" style={{ gap: 6 }}>
          {i > 0 && <ChevronRight aria-hidden="true" />}
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="back-link">
      <ArrowLeft aria-hidden="true" />
      {children}
    </Link>
  );
}

export function PageHead({ crumbs, back, title, sublabel, hint, actions, aside }: { crumbs?: { label: string; to?: string }[]; back?: { to: string; label: string }; title: string; sublabel?: string; hint?: ReactNode; actions?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="titles">
        {back && <BackLink to={back.to}>{back.label}</BackLink>}
        {crumbs && <Crumbs items={crumbs} />}
        {title && (
          <h1 id="page-title" tabIndex={-1}>
            {title}
            {sublabel && <span className="sublabel">{sublabel}</span>}
          </h1>
        )}
        {hint && <p className="muted">{hint}</p>}
      </div>
      {(actions || aside) && (
        <div className="actions">
          {aside}
          {actions}
        </div>
      )}
    </header>
  );
}

/* ------------------------------ Stepper ------------------------------ */
/** One line showing both steps and approval gates (fixes the "two counters" confusion from the Phase 3 user check, P3). */
export function PlanStepper({ market, business, finance, pm }: { market: StageStatus; business: StageStatus; finance: StageStatus; pm: StageStatus }) {
  const items: { label: string; gate?: boolean; state: 'done' | 'current' | 'todo' }[] = [
    { label: '1 Market research', state: market === 'complete' ? 'done' : market === 'working' || market === 'error' ? 'current' : 'todo' },
    { label: 'Approval 1', gate: true, state: market === 'complete' ? 'done' : market === 'awaiting_approval' ? 'current' : 'todo' },
    { label: '2 Business plan', state: business === 'complete' ? 'done' : business === 'working' || business === 'error' ? 'current' : 'todo' },
    { label: 'Approval 2', gate: true, state: business === 'complete' ? 'done' : business === 'awaiting_approval' ? 'current' : 'todo' },
    { label: '3 Financial projections', state: finance === 'complete' ? 'done' : finance === 'working' || finance === 'error' ? 'current' : 'todo' },
    { label: 'Report', state: pm === 'complete' ? 'done' : finance === 'complete' ? 'current' : 'todo' },
  ];
  return (
    <ol className="stepper" aria-label="Plan progress" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {items.map((it, i) => (
        <li key={it.label} className="row" style={{ gap: 6 }}>
          {i > 0 && <span className="step-sep" aria-hidden="true" />}
          <span className={`step ${it.gate ? 'gate' : ''} ${it.state === 'done' ? 'done' : it.state === 'current' ? 'current' : ''}`} aria-current={it.state === 'current' ? 'step' : undefined}>
            {it.state === 'done' && <Check aria-hidden="true" />}
            {it.gate && it.state !== 'done' && <Hourglass aria-hidden="true" />}
            {it.label}
            <span className="sr-only">{it.state === 'done' ? ' (done)' : it.state === 'current' ? ' (now)' : ' (not yet)'}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export { X };
