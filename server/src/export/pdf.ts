import PDFDocument from 'pdfkit';
import { DISCLAIMER, claimLabel, pkr, reportText, type ExportPlan } from './content.js';
import type { Claim, Source } from '../types.js';

const INK = '#0B1020';
const MUTED = '#586179';
const BRAND = '#5B4CF0';
const LINE = '#E6E9F2';
const SOFT = '#F2F4FA';

export async function buildPdf(plan: ExportPlan): Promise<{ buffer: Buffer; pages: number }> {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 64, left: 56, right: 56 }, bufferPages: true, info: { Title: plan.title, Author: 'CoFound' } });
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<void>((r) => doc.on('end', () => r()));

  const W = doc.page.width - 112;
  const m = plan.stages.market.output;
  const b = plan.stages.business.output;
  const f = plan.stages.finance.output;
  const a = plan.assumptions!;
  const p = plan.projection!;
  const text = reportText(plan);
  const sources: Source[] = m.sources ?? [];

  const h1 = (t: string) => doc.font('Helvetica-Bold').fontSize(22).fillColor(INK).text(t, { width: W });
  const h2 = (n: number, t: string) => {
    if (doc.y > doc.page.height - 180) doc.addPage();
    doc.moveDown(1.1).font('Helvetica-Bold').fontSize(15).fillColor(BRAND).text(`${n}  ${t}`, { width: W });
    doc.moveTo(56, doc.y + 4).lineTo(56 + W, doc.y + 4).strokeColor(LINE).lineWidth(1).stroke();
    doc.moveDown(0.7);
  };
  const h3 = (t: string) => doc.moveDown(0.5).font('Helvetica-Bold').fontSize(11.5).fillColor(INK).text(t, { width: W }).moveDown(0.2);
  const body = (t: string) => doc.font('Helvetica').fontSize(10.5).fillColor(INK).text(t, { width: W, lineGap: 2.5, align: 'left' });
  const small = (t: string) => doc.font('Helvetica').fontSize(9).fillColor(MUTED).text(t, { width: W, lineGap: 1.5 });
  const bullet = (t: string) => {
    const y = doc.y;
    doc.font('Helvetica').fontSize(10.5).fillColor(INK).text('•', 60, y).text(t, 74, y, { width: W - 18, lineGap: 2 });
    doc.x = 56;
  };
  const claims = (list: Claim[]) => {
    for (const c of list) {
      if (doc.y > doc.page.height - 120) doc.addPage();
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor(INK).text(`${c.heading}: `, { continued: true, width: W }).font('Helvetica').text(c.text, { width: W, lineGap: 2 });
      small(claimLabel(c, sources));
      doc.moveDown(0.35);
    }
  };
  const table = (headers: string[], rows: string[][], widths: number[]) => {
    const rowH = 20;
    const draw = (cells: string[], y: number, bold: boolean, fill?: string) => {
      if (fill) doc.rect(56, y, W, rowH).fill(fill);
      let x = 56;
      cells.forEach((c, i) => {
        const right = i > 0 && /^(PKR|-?\d|Month|—)/.test(c);
        doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(INK).text(c, x + 6, y + 6, { width: widths[i] - 12, align: right ? 'right' : 'left', lineBreak: false, ellipsis: true });
        x += widths[i];
      });
      doc.moveTo(56, y + rowH).lineTo(56 + W, y + rowH).strokeColor(LINE).lineWidth(0.6).stroke();
    };
    if (doc.y > doc.page.height - 64 - rowH * Math.min(rows.length + 1, 6)) doc.addPage();
    let y = doc.y;
    draw(headers, y, true, SOFT);
    y += rowH;
    rows.forEach((r) => {
      if (y > doc.page.height - 64 - rowH) {
        doc.addPage();
        y = doc.y;
        draw(headers, y, true, SOFT);
        y += rowH;
      }
      draw(r, y, false);
      y += rowH;
    });
    doc.y = y + 8;
    doc.x = 56;
  };

  /* ---------- cover block ---------- */
  doc.rect(0, 0, doc.page.width, 8).fill(BRAND);
  doc.font('Helvetica-Bold').fontSize(10).fillColor(BRAND).text('COFOUND STARTUP PLAN', 56, 40);
  doc.moveDown(0.4);
  h1(plan.title);
  doc.moveDown(0.2);
  small(`${plan.idea.city}${plan.idea.area ? `, ${plan.idea.area}` : ''} · Prepared ${new Date(plan.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · All stages approved by the founder`);
  doc.moveDown(1);

  // Key figures
  const boxes = [
    ['Break-even', p.breakEvenMonth ? `Month ${p.breakEvenMonth}` : 'Not in 12 months', 'first month income covers all costs'],
    ['Funding needed', pkr(p.peakFundingNeed), p.fundingGap > 0 ? `${pkr(p.fundingGap)} more than your budget` : 'covered by your starting budget'],
    [`Price per ${a.unitLabel}`, pkr(a.pricePerUnit), `margin ${pkr(p.marginPerUnit)} per ${a.unitLabel}`],
  ];
  const bw = (W - 20) / 3;
  const by = doc.y;
  boxes.forEach(([label, value, note], i) => {
    const x = 56 + i * (bw + 10);
    doc.roundedRect(x, by, bw, 68, 6).fillAndStroke(SOFT, LINE);
    doc.font('Helvetica').fontSize(8.5).fillColor(MUTED).text(label.toUpperCase(), x + 10, by + 10, { width: bw - 20 });
    doc.font('Helvetica-Bold').fontSize(15).fillColor(INK).text(value, x + 10, by + 24, { width: bw - 20 });
    doc.font('Helvetica').fontSize(8).fillColor(MUTED).text(note, x + 10, by + 46, { width: bw - 20 });
  });
  doc.x = 56;
  doc.y = by + 80;

  /* ---------- 1 Summary ---------- */
  h2(1, 'Summary');
  body(text.summary);
  doc.moveDown(0.4);
  small(`Idea: ${plan.idea.idea}  ·  Customers: ${plan.idea.customers}`);

  /* ---------- 2 Market ---------- */
  h2(2, 'Market research');
  body(text.market);
  h3('Customer groups');
  m.segments.forEach((s) => bullet(`${s.name} — ${s.description}`));
  if (m.competitors.length) {
    h3('Competitors');
    table(
      ['Competitor', 'What they offer', 'Price', 'Source'],
      m.competitors.map((c) => [c.name, c.offering, c.priceText, c.sourceId ?? 'Estimate']),
      [W * 0.3, W * 0.36, W * 0.2, W * 0.14],
    );
  }
  h3('Findings');
  claims(m.claims);

  /* ---------- 3 Business ---------- */
  h2(3, 'Business plan and pricing');
  body(text.business);
  h3('Value proposition');
  body(b.valueProposition);
  h3('Offerings');
  table(['Offering', 'Description', 'Price'], b.offerings.map((o) => [o.name, o.description, `${pkr(o.pricePKR)} ${o.unit}`]), [W * 0.28, W * 0.44, W * 0.28]);
  h3('Go-to-market: first three months');
  b.goToMarket.forEach((g) => bullet(`${g.step}: ${g.detail}`));
  h3('Findings');
  claims(b.claims);

  /* ---------- 4 Costs ---------- */
  h2(4, 'Twelve-month costs (PKR)');
  body(text.finance);
  h3('Assumptions');
  table(
    ['Assumption', 'Value'],
    [
      [`Price per ${a.unitLabel}`, pkr(a.pricePerUnit)],
      ['Orders per week (month 1)', String(a.unitsPerWeek)],
      ['Growth in orders per month', `${a.monthlyGrowthPct}%`],
      [`Ingredient or material cost per ${a.unitLabel}`, pkr(a.variableCostPerUnit)],
      [`Delivery cost per ${a.unitLabel}`, pkr(a.deliveryCostPerUnit)],
      ...a.fixedMonthly.map((l) => [`Monthly: ${l.label}`, pkr(l.amount)]),
      ...a.startupCosts.map((l) => [`One-time: ${l.label}`, pkr(l.amount)]),
      ['Starting budget', pkr(a.startingBudget)],
    ],
    [W * 0.66, W * 0.34],
  );
  h3('Month by month');
  table(
    ['Month', 'Orders', 'Revenue', 'Costs', 'Profit', 'Cash position'],
    p.months.map((r) => [
      `Month ${r.month}`,
      String(r.units),
      pkr(r.revenue),
      pkr(r.variableCosts + r.fixedCosts),
      pkr(r.profit),
      pkr(r.cumulativeCash),
    ]),
    [W * 0.12, W * 0.1, W * 0.195, W * 0.195, W * 0.19, W * 0.2],
  );

  /* ---------- 5 Break-even ---------- */
  h2(5, 'Break-even and funding');
  body(
    p.breakEvenMonth
      ? `Break-even means the month when income first covers all monthly costs. With these numbers that is month ${p.breakEvenMonth}. ` +
          (p.paybackMonth ? `The money spent to start is earned back by month ${p.paybackMonth}.` : 'The money spent to start is not earned back within 12 months.')
      : 'Break-even means the month when income first covers all monthly costs. With these numbers the business does not reach it within 12 months. Try a higher price, lower costs or more orders in the Assumption Editor.',
  );
  doc.moveDown(0.4);
  body(
    `You need about ${pkr(p.peakFundingNeed)} in total (startup costs plus early losses). ` +
      (p.fundingGap > 0 ? `That is ${pkr(p.fundingGap)} more than your starting budget of ${pkr(a.startingBudget)}.` : 'Your starting budget covers this.'),
  );
  doc.moveDown(0.4);
  body(`Twelve-month revenue: ${pkr(p.totalRevenue)}. Twelve-month profit: ${pkr(p.totalProfit)}.`);
  h3('Findings');
  claims(f.claims);

  /* ---------- 6 Sources ---------- */
  h2(6, 'Sources');
  if (sources.length) sources.forEach((s) => bullet(`[${s.id}] ${s.title}. ${s.url} (checked ${s.checkedAt})`));
  else body('No web sources were found. Every claim in this report is a model estimate.');
  doc.moveDown(0.8);
  small(DISCLAIMER);

  /* ---------- footer page numbers ---------- */
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font('Helvetica').fontSize(8.5).fillColor(MUTED).text(`${plan.title} · CoFound`, 56, doc.page.height - 40, { width: W / 2, lineBreak: false });
    doc.text(`Page ${i + 1} of ${range.count}`, 56 + W / 2, doc.page.height - 40, { width: W / 2, align: 'right', lineBreak: false });
    doc.page.margins.bottom = bottom;
  }
  const pages = range.count;
  doc.end();
  await done;
  return { buffer: Buffer.concat(chunks), pages };
}
