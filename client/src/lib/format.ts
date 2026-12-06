export const pkr = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : `${n < 0 ? '−' : ''}PKR ${Math.abs(Math.round(n)).toLocaleString('en-PK')}`;

/** Pakistani readers often think in lakh: 150000 → "1.5 lakh" (Phase 3 user check, P2). */
export function inWords(n: number | null | undefined): string {
  if (!n || n < 1000) return '';
  if (n >= 10_000_000) return `${trim(n / 10_000_000)} crore`;
  if (n >= 100_000) return `${trim(n / 100_000)} lakh`;
  return `${trim(n / 1000)} thousand`;
}
const trim = (x: number) => (Math.round(x * 100) / 100).toString();

/** Accepts "150000", "150,000", "1.5 lakh", "2 crore", "50k". Returns null when empty, NaN when unreadable. */
export function parseMoney(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/pkr|rs\.?|,/g, '').trim();
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(lakh|lac|lakhs|crore|cr|k|thousand)?$/);
  if (!m) return NaN;
  const v = parseFloat(m[1]);
  const mult = { lakh: 1e5, lac: 1e5, lakhs: 1e5, crore: 1e7, cr: 1e7, k: 1e3, thousand: 1e3 }[m[2] ?? ''] ?? 1;
  return Math.round(v * mult);
}

export function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function whenEdited(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return `Today, ${timeOf(iso)}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `Yesterday, ${timeOf(iso)}`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
