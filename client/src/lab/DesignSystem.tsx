import { Check, CircleCheck, CircleExclamationPoint, FileText, House, Info, LayoutGrid, Lightbulb, Plus, Settings as Cog, X } from 'lucide-react';
import { Logo, StageChip } from '../ui/components';

/** Living style guide (report Section 2): the same tokens and components the app uses, every state side by side. */

const COLOURS = [
  ['Primary', '#5B4CF0', 'Primary actions, links, active nav', 'White', '5.62:1'],
  ['Primary pressed', '#4338CA', 'Hover / pressed', 'White', '7.90:1'],
  ['Brand violet', '#7C3AED', 'Gradient end (buttons, hero)', 'White', '5.70:1'],
  ['Midnight', '#0E1430', 'Sidebar, hero, toasts', 'Text #E6E9F5', '14.93:1'],
  ['Teal', '#0B7A76', 'Source badges, Market desk', 'White', '5.1:1'],
  ['Background', '#F5F7FB', 'App background', 'Text #0B1020', '17.65:1'],
  ['Text', '#0B1020', 'Body text and headings', 'on Background', '17.65:1'],
  ['Text muted', '#586179', 'Hints, captions', 'on Background', '5.76:1'],
  ['Error', '#C0263B', 'Errors (+ icon + words)', 'on #FFF1F3', '5.34:1'],
  ['Success', '#08805A', 'Complete, saved', 'on #E9FBF3', '4.61:1'],
  ['Warning', '#B4530A', 'Waiting for you, low confidence', 'on #FFF7E8', '4.72:1'],
  ['Info', '#1D62D6', 'Working, moderate confidence', 'on #EEF5FF', '5.08:1'],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card card-pad stack" style={{ padding: 28 }}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const lbl = (t: string) => <span className="micro muted" style={{ fontWeight: 650 }}>{t}</span>;

export default function DesignSystem() {
  return (
    <div style={{ padding: 32, background: 'var(--c-bg)', minHeight: '100vh' }} className="stack">
      <div className="row">
        <Logo size={40} />
        <h1>CoFound Design System</h1>
        <span className="muted">v1.0 · Phase 4</span>
      </div>

      <Section title="Colours (WCAG 2.2 AA checked)">
        <div className="grid-4">
          {COLOURS.map(([n, hex, use, on, ratio]) => (
            <div key={n} className="stack-sm" style={{ gap: 6 }}>
              <div style={{ height: 64, borderRadius: 12, background: hex, border: '1px solid var(--c-border)' }} />
              <b>{n} <span className="muted num" style={{ fontWeight: 500 }}>{hex}</span></b>
              <span className="small muted">{use}</span>
              <span className="micro"><Check style={{ width: 13, color: 'var(--c-success)', verticalAlign: -2 }} /> {ratio} · {on}</span>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid-2">
        <Section title="Typography — Inter">
          <p style={{ fontSize: 28, fontWeight: 700 }}>Heading 1 · 28/700</p>
          <p style={{ fontSize: 20, fontWeight: 650 }}>Heading 2 · 20/650</p>
          <p style={{ fontSize: 17, fontWeight: 600 }}>Heading 3 · 17/600</p>
          <p>Body · 16/400 — Describe your idea in your own words.</p>
          <p className="small muted" style={{ fontWeight: 500 }}>Caption · 14/500 — Checked 2 Dec 2026</p>
          <p style={{ fontWeight: 600 }}>Button · 16/600</p>
        </Section>
        <Section title="Spacing, radius and icons">
          <div className="row" style={{ alignItems: 'flex-end' }}>
            {[4, 8, 12, 16, 24, 32, 48, 64].map((s) => (
              <div key={s} className="stack-sm" style={{ alignItems: 'center', gap: 4 }}>
                <div style={{ width: s, height: s, background: 'var(--c-primary)', borderRadius: 3 }} />
                <span className="micro muted">{s}</span>
              </div>
            ))}
          </div>
          <p className="small muted">8-point grid (4 for fine steps). Radius 8 / 12 / 16 / pill. Touch targets ≥ 44 px. Layout: 248 px sidebar + 12-column content, max 1280 px.</p>
          <div className="row" style={{ color: 'var(--c-text-muted)' }}>
            <House /> <LayoutGrid /> <FileText /> <Cog /> <Lightbulb /> <Info /> <span className="small">Lucide icons, 20 px, 2 px stroke</span>
          </div>
        </Section>
      </div>

      <Section title="Button — Primary · Secondary · Text × Default · Pressed · Disabled · Loading">
        {(['primary', 'secondary', 'text'] as const).map((v) => (
          <div key={v} className="row" style={{ gap: 20 }}>
            <span style={{ width: 90 }}>{lbl(v[0].toUpperCase() + v.slice(1))}</span>
            <button className={`btn btn-${v}`}><Plus /> <span>New Plan</span></button>
            <button className={`btn btn-${v}`} style={{ background: v === 'primary' ? 'var(--c-primary-hover)' : v === 'secondary' ? 'var(--c-surface-2)' : 'var(--c-primary-tint)', transform: 'translateY(1px)' }}><Plus /> <span>Pressed</span></button>
            <button className={`btn btn-${v}`} disabled><Plus /> <span>Disabled</span></button>
            <button className={`btn btn-${v}`} data-loading="true" style={{ cursor: 'progress' }}><span className="spinner" /> <span>Saving…</span></button>
          </div>
        ))}
      </Section>

      <Section title="Input field — Default · Focused · Filled · Error · Disabled">
        <div className="grid-3" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {[
            ['Default', '', {}],
            ['Focused', '', { borderColor: 'var(--c-primary)', boxShadow: '0 0 0 4px rgba(67,56,202,.18)' }],
            ['Filled', 'Students near GCUF', {}],
            ['Error', 'abc', {}],
            ['Disabled', 'Locked after start', {}],
          ].map(([s, val, st]) => (
            <div key={s as string} className="field">
              <span className="field-label">Who are your customers? <span className="req">Required</span></span>
              <input className="input" readOnly value={val as string} placeholder="e.g. university students" style={st as React.CSSProperties} aria-invalid={s === 'Error'} disabled={s === 'Disabled'} aria-label={s as string} />
              {s === 'Error' ? <p className="field-error"><CircleExclamationPoint />Tell us who your customers are.</p> : <p className="field-hint">{s as string}</p>}
            </div>
          ))}
        </div>
      </Section>

      <div className="grid-2">
        <Section title="Navigation — sidebar item states">
          <div className="nav" style={{ maxWidth: 260 }}>
            <span className="nav-item"><House /> <span>My Plans (default)</span></span>
            <span className="nav-item" aria-current="page"><LayoutGrid /> <span>Team Floor (active)<span className="sub">AI team progress</span></span></span>
            <span className="nav-item" aria-disabled="true"><FileText /> <span>Report (disabled)</span></span>
          </div>
        </Section>
        <Section title="Status chips — icon + words, never colour alone">
          <div className="row-wrap">
            <StageChip status="working" /> <StageChip status="awaiting_approval" /> <StageChip status="complete" /> <StageChip status="error" /> <StageChip status="not_started" />
          </div>
          <div className="row-wrap">
            <span className="badge-btn badge-source">Source</span> <span className="badge-btn badge-estimate">Model estimate</span>
          </div>
        </Section>
      </div>

      <Section title="Card / list item — Default · Pressed · With image · Without image">
        <div className="grid-4">
          <div className="card card-pad stack-sm"><b>Student Tiffin Service</b><span className="small muted">Faisalabad · Report ready</span><StageChip status="complete" label="Complete" /></div>
          <div className="card card-pad stack-sm" style={{ background: '#fbfbfe', boxShadow: 'none', transform: 'translateY(1px)', borderColor: '#c5c8da' }}><b>Pressed</b><span className="small muted">Lahore · Step 1 of 3</span><StageChip status="awaiting_approval" label="Awaiting approval" /></div>
          <div className="card stack-sm" style={{ overflow: 'hidden' }}><div style={{ height: 70, background: 'linear-gradient(135deg,#e6f4f2,#eef0ff)' }} /><div className="card-pad stack-sm" style={{ paddingTop: 8 }}><b>With image</b><span className="small muted">Desk preview</span></div></div>
          <div className="card card-pad stack-sm"><b>Without image</b><span className="small muted">Text only</span></div>
        </div>
      </Section>

      <Section title="Feedback — toast, dialog, empty state, loading">
        <div className="grid-4" style={{ alignItems: 'start' }}>
          <div className="toast success" style={{ animation: 'none' }}><CircleCheck /><span className="msg">“Bakery” was deleted.</span><span className="btn btn-text btn-sm">Undo</span><X style={{ width: 18 }} /></div>
          <div className="dialog" style={{ padding: 20, animation: 'none', boxShadow: 'var(--shadow-2)' }}><b>Approve market research?</b><p className="small muted">The Business Plan Agent will start.</p><div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}><span className="btn btn-secondary btn-sm">Cancel</span><span className="btn btn-primary btn-sm">Approve</span></div></div>
          <div className="card"><div className="empty" style={{ padding: 20 }}><div className="empty-icon" style={{ width: 44, height: 44 }}><Lightbulb /></div><b>No plans yet</b><span className="small muted">Start your first plan.</span></div></div>
          <div className="card card-pad stack-sm" style={{ alignItems: 'center' }}><span className="spinner spinner-lg" /><span className="small muted">Loading your plans…</span><div className="skeleton" style={{ height: 12, width: '100%' }} /></div>
        </div>
      </Section>
    </div>
  );
}
