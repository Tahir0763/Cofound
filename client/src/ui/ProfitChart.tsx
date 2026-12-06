import { useState } from 'react';
import type { MonthRow } from '../lib/types';
import { pkr } from '../lib/format';

/**
 * Monthly profit (diverging around zero): indigo above = profit, burnt orange below = loss.
 * Palette validated for colour-vision deficiency (ΔE ≥ 29). Single axis, thin bars with rounded data ends,
 * a direct label on the break-even month, and a hover/focus tooltip on every bar. The table below is the text view.
 */
export function ProfitChart({ months, breakEven }: { months: MonthRow[]; breakEven: number | null }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 760;
  const H = 260;
  const padL = 64;
  const padR = 12;
  const padT = 28;
  const padB = 34;
  const max = Math.max(1, ...months.map((m) => m.profit));
  const min = Math.min(0, ...months.map((m) => m.profit));
  const span = max - min || 1;
  const y = (v: number) => padT + ((max - v) / span) * (H - padT - padB);
  const slot = (W - padL - padR) / months.length;
  const bw = Math.min(34, slot * 0.56);
  const zero = y(0);
  const ticks = [max, max / 2, 0, min / 2, min].filter((v, i, a) => a.findIndex((x) => Math.abs(x - v) < span * 0.08) === i);
  const short = (v: number) => (Math.abs(v) >= 100000 ? `${(v / 100000).toFixed(1)}L` : Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);
  const h = hover !== null ? months[hover] : null;

  return (
    <figure style={{ margin: 0 }}>
      <div className="legend" aria-hidden="true">
        <span><i style={{ background: '#5B4CF0' }} /> Profit</span>
        <span><i style={{ background: '#C4561D' }} /> Loss</span>
        <span className="muted">L = lakh, k = thousand (PKR)</span>
      </div>
      <div style={{ position: 'relative' }}>
        <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Monthly profit for 12 months. ${breakEven ? `Break-even in month ${breakEven}.` : 'No break-even within 12 months.'} The table below lists every value.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#8B8FA8' : '#ECEDF3'} strokeWidth={t === 0 ? 1.5 : 1} />
              <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#52566E">
                {short(t)}
              </text>
            </g>
          ))}
          {months.map((m, i) => {
            const cx = padL + slot * i + slot / 2;
            const top = Math.min(y(m.profit), zero);
            const hgt = Math.max(2, Math.abs(y(m.profit) - zero));
            const pos = m.profit >= 0;
            const r = Math.min(4, hgt / 2);
            // rounded data end, square at the baseline
            const d = pos
              ? `M${cx - bw / 2},${zero} V${top + r} Q${cx - bw / 2},${top} ${cx - bw / 2 + r},${top} H${cx + bw / 2 - r} Q${cx + bw / 2},${top} ${cx + bw / 2},${top + r} V${zero} Z`
              : `M${cx - bw / 2},${zero} V${zero + hgt - r} Q${cx - bw / 2},${zero + hgt} ${cx - bw / 2 + r},${zero + hgt} H${cx + bw / 2 - r} Q${cx + bw / 2},${zero + hgt} ${cx + bw / 2},${zero + hgt - r} V${zero} Z`;
            return (
              <g key={m.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`Month ${m.month}: ${m.profit >= 0 ? 'profit' : 'loss'} ${pkr(Math.abs(m.profit))}`}>
                <rect x={cx - slot / 2} y={padT} width={slot} height={H - padT - padB} fill={hover === i ? '#F3F3FA' : 'transparent'} />
                <path d={d} fill={pos ? '#5B4CF0' : '#C4561D'} opacity={hover === null || hover === i ? 1 : 0.55} />
                <text x={cx} y={H - 12} textAnchor="middle" fontSize="12" fill="#52566E" fontWeight={m.month === breakEven ? 700 : 400}>
                  M{m.month}
                </text>
                {m.month === breakEven && (
                  <text x={cx} y={top - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1B1D2E">
                    Break-even
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {h && (
          <div
            role="status"
            style={{
              position: 'absolute',
              left: `${((padL + slot * (hover ?? 0) + slot / 2) / W) * 100}%`,
              top: 0,
              transform: 'translate(-50%, -100%)',
              background: '#1B1D2E',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: 10,
              fontSize: 13,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              boxShadow: 'var(--shadow-2)',
            }}
          >
            <b>Month {h.month}</b> · {h.units} orders
            <br />
            Revenue {pkr(h.revenue)} · Costs {pkr(h.variableCosts + h.fixedCosts)}
            <br />
            {h.profit >= 0 ? 'Profit' : 'Loss'} <b>{pkr(Math.abs(h.profit))}</b>
          </div>
        )}
      </div>
    </figure>
  );
}
