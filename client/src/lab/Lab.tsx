import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, FileText, Hourglass, Plus, Square, SquareCheck, TriangleExclamationPoint, PenLine, LoaderCircle } from 'lucide-react';
import { AppShell } from '../layout/AppShell';
import { Button, ConfidenceTag, PageHead, PlanChip } from '../ui/components';
import type { Confidence, PlanStatus } from '../lib/types';

/**
 * Design exploration (Phase 4, Section 3.2): the "B" versions of three key screens, built with the same design
 * system so they can be compared fairly with the chosen "A" designs. They use fixed sample data and are not
 * linked from the app; open /lab/home-b, /lab/idea-b or /lab/review-b.
 */

const PLANS: { title: string; stage: string; status: PlanStatus; city: string; when: string }[] = [
  { title: 'Home Bakery Online Orders', stage: 'Step 1 of 3: Market research', status: 'awaiting_approval', city: 'Lahore', when: 'Today, 10:42' },
  { title: 'Student Tiffin Service', stage: 'Report ready', status: 'complete', city: 'Faisalabad', when: '12 Nov 2026' },
  { title: 'Weekend Baking Classes', stage: 'New Plan (draft)', status: 'draft', city: 'Lahore', when: '3 Nov 2026' },
  { title: 'Campus Laundry Pickup', stage: 'Step 2 of 3: Business plan', status: 'working', city: 'Islamabad', when: 'Yesterday, 18:05' },
];

function HomeB() {
  const cols: { title: string; match: PlanStatus[]; hint: string }[] = [
    { title: 'Needs you', match: ['awaiting_approval', 'needs_decision', 'error'], hint: 'Approve or decide to keep going' },
    { title: 'In progress', match: ['working'], hint: 'Your teammates are working' },
    { title: 'Drafts', match: ['draft'], hint: 'Not sent to AI yet' },
    { title: 'Complete', match: ['complete'], hint: 'Ready to download' },
  ];
  return (
    <>
      <PageHead title="My Plans" hint="Version B — plans grouped on a board by what they need from you." />
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {[
          { Icon: Plus, t: 'New Plan', d: 'Start from your idea', primary: true },
          { Icon: ArrowRight, t: 'Continue last plan', d: 'Home Bakery Online Orders' },
          { Icon: BookOpen, t: 'Help and guide', d: 'Replay the tour' },
        ].map((q) => (
          <div key={q.t} className={`card card-pad card-interactive row ${q.primary ? 'card-accent' : ''}`} style={{ gap: 16 }}>
            <span className="agent-dot" style={{ background: q.primary ? 'var(--c-primary)' : 'var(--c-surface-2)', color: q.primary ? '#fff' : 'var(--c-text)' }}>
              <q.Icon aria-hidden="true" />
            </span>
            <span className="stack-sm" style={{ gap: 0 }}>
              <b>{q.t}</b>
              <span className="small muted">{q.d}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="grid-4" style={{ alignItems: 'start' }}>
        {cols.map((c) => (
          <section key={c.title} className="card card-quiet card-pad stack-sm" style={{ minHeight: 420 }}>
            <h2 style={{ fontSize: 16 }}>
              {c.title} <span className="muted">({PLANS.filter((p) => c.match.includes(p.status)).length})</span>
            </h2>
            <p className="micro muted" style={{ marginBottom: 6 }}>{c.hint}</p>
            {PLANS.filter((p) => c.match.includes(p.status)).map((p) => (
              <article key={p.title} className="card card-pad card-interactive stack-sm" style={{ padding: 16 }}>
                <b>{p.title}</b>
                <span className="small muted">{p.city} · {p.when}</span>
                <span className="small">{p.stage}</span>
                <PlanChip status={p.status} />
              </article>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

function IdeaB() {
  return (
    <>
      <PageHead crumbs={[{ label: 'My Plans', to: '/plans' }, { label: 'New Plan' }]} title="New Plan" hint="Version B — one question at a time, like a conversation." />
      <div style={{ maxWidth: 760, margin: '24px auto 0' }} className="stack">
        <div className="row">
          <span className="small muted" style={{ fontWeight: 650 }}>Question 2 of 5</span>
          <span className="spacer" />
          <span className="small muted">About 1 minute left</span>
        </div>
        <div className="progress" aria-hidden="true">
          <span style={{ width: '40%' }} />
        </div>
        <div className="card card-pad stack" style={{ padding: 40, gap: 20 }}>
          <p className="small muted">You said: “A tiffin service that delivers home-cooked lunch to university students in Faisalabad.”</p>
          <h2 style={{ fontSize: 28 }}>Who are your customers?</h2>
          <input className="input" style={{ fontSize: 20, minHeight: 60 }} defaultValue="Students and hostel residents near campus" aria-label="Who are your customers?" />
          <p className="small muted">Tip: name a real group, e.g. “students near GCUF”, not “young people”.</p>
          <div className="row" style={{ marginTop: 12 }}>
            <Button variant="secondary" icon={<ArrowLeft aria-hidden="true" />}>Back</Button>
            <span className="spacer" />
            <span className="small muted">Press Enter ↵</span>
            <Button size="lg" icon={<ArrowRight aria-hidden="true" />}>Next</Button>
          </div>
        </div>
        <div className="row-wrap" style={{ justifyContent: 'center' }}>
          {['Idea', 'Customers', 'City', 'Budget', 'Price'].map((s, i) => (
            <span key={s} className={`step ${i === 0 ? 'done' : i === 1 ? 'current' : ''}`}>{i + 1} {s}</span>
          ))}
        </div>
      </div>
    </>
  );
}

const CLAIMS: { h: string; t: string; c: Confidence; r: string; src: boolean }[] = [
  { h: 'Target customers', t: 'Working women aged 25–40 in Lahore order cakes online for family events.', c: 'Moderate', r: 'one survey, small sample', src: true },
  { h: 'Competitors', t: '6 home bakers sell 1 kg cakes on Instagram in Gulberg and DHA for PKR 2,200–2,800.', c: 'High', r: 'prices from 6 sellers', src: true },
  { h: 'Demand', t: 'About 30–40 orders a week is possible in year one.', c: 'Low', r: 'no local data, based on similar cities', src: false },
  { h: 'Pricing', t: 'Customers notice price rises above PKR 2,800.', c: 'Moderate', r: 'national price data', src: true },
];

function ReviewB() {
  const [checked, setChecked] = useState<boolean[]>([true, true, false, false]);
  const done = checked.filter(Boolean).length;
  return (
    <>
      <PageHead back={{ to: '#', label: 'Back to Team Floor' }} title="Review and Approve: Market Research" hint="Version B — tick each claim as checked; Approve unlocks when every claim is ticked." />
      <div className="card" style={{ marginBottom: 96 }}>
        <table className="table">
          <thead>
            <tr>
              <th scope="col" style={{ width: 90 }}>Checked</th>
              <th scope="col">Claim</th>
              <th scope="col">Confidence</th>
              <th scope="col">Evidence</th>
            </tr>
          </thead>
          <tbody>
            {CLAIMS.map((c, i) => (
              <tr key={c.h} style={c.c === 'Low' ? { background: 'var(--c-warning-bg)' } : undefined}>
                <td>
                  <button className="btn btn-ghost btn-icon" aria-pressed={checked[i]} aria-label={`Mark ${c.h} as checked`} onClick={() => setChecked((x) => x.map((v, j) => (j === i ? !v : v)))}>
                    {checked[i] ? <SquareCheck aria-hidden="true" style={{ color: 'var(--c-primary)' }} /> : <Square aria-hidden="true" />}
                  </button>
                </td>
                <td>
                  <b>{c.h}</b>
                  <div>{c.t}</div>
                </td>
                <td className="small"><ConfidenceTag level={c.c} reason={c.r} /></td>
                <td>{c.src ? <span className="badge-btn badge-source">Source</span> : <span className="badge-btn badge-estimate">Model estimate</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ position: 'fixed', left: 'var(--sidebar-w)', right: 0, bottom: 0, background: '#fff', borderTop: '1px solid var(--c-border)', boxShadow: 'var(--shadow-3)', padding: '16px 32px' }} className="row">
        <span className="row" style={{ gap: 8 }}>
          {done === CLAIMS.length ? <CircleCheck style={{ color: 'var(--c-success)' }} aria-hidden="true" /> : <TriangleExclamationPoint style={{ color: 'var(--c-warning)' }} aria-hidden="true" />}
          <b>{done} of {CLAIMS.length} claims checked</b>
        </span>
        <span className="spacer" />
        <Button variant="secondary">Request revision</Button>
        <Button size="lg" disabled={done < CLAIMS.length}>Approve</Button>
      </div>
    </>
  );
}

function FloorB() {
  const rows = [
    { n: 'Market Research Agent', s: 'Waiting for you', Icon: Hourglass, c: 'var(--c-warning)', d: 'Found 6 competitors and 2 customer groups' },
    { n: 'Business Plan Agent', s: 'Not started', Icon: Square, c: 'var(--c-text-muted)', d: 'Starts after you approve the market research' },
    { n: 'Financial Projections Agent', s: 'Not started', Icon: Square, c: 'var(--c-text-muted)', d: 'Starts after you approve the business plan' },
    { n: 'Project Manager Agent', s: 'Working', Icon: LoaderCircle, c: 'var(--c-info)', d: 'Checking that the findings agree' },
  ];
  return (
    <>
      <PageHead title="Team Floor" sublabel="AI team progress" hint="Version B — a vertical timeline instead of the 2D office." />
      <div className="card card-pad stack" style={{ maxWidth: 820 }}>
        {rows.map((r, i) => (
          <div key={r.n} className="row" style={{ alignItems: 'flex-start', gap: 16, paddingBottom: 16, borderBottom: i < 3 ? '1px solid var(--c-border)' : 0 }}>
            <r.Icon aria-hidden="true" style={{ color: r.c, marginTop: 2 }} />
            <span className="stack-sm spacer" style={{ gap: 2 }}>
              <b>{r.n}</b>
              <span className="small muted">{r.d}</span>
            </span>
            <span className="small" style={{ fontWeight: 650, color: r.c }}>{r.s}</span>
          </div>
        ))}
        <Button style={{ alignSelf: 'flex-start' }} icon={<PenLine aria-hidden="true" />}>Review market research</Button>
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>
        <FileText aria-hidden="true" style={{ width: 14 }} /> Kept as an accessible fallback idea; the office metaphor (A) was kept from Phase 1.
      </p>
    </>
  );
}

export default function Lab() {
  const { screen } = useParams();
  return <AppShell>{screen === 'idea-b' ? <IdeaB /> : screen === 'review-b' ? <ReviewB /> : screen === 'floor-b' ? <FloorB /> : <HomeB />}</AppShell>;
}
