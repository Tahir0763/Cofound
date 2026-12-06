import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { DISCLAIMER, claimLabel, pkr, reportText, type ExportPlan } from './content.js';
import type { Claim, Source } from '../types.js';

const p = (text: string, opts: { bold?: boolean; size?: number; color?: string } = {}) =>
  new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text, bold: opts.bold, size: opts.size ?? 22, color: opts.color })] });
const h = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) => new Paragraph({ text, heading: level, spacing: { before: 240, after: 120 } });
const bullet = (text: string) => new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 60 } });

function table(headers: string[], rows: string[][]) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'E6E9F2' };
  const cell = (t: string, head = false) =>
    new TableCell({
      shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F4FA' } : undefined,
      borders: { top: border, bottom: border, left: border, right: border },
      children: [new Paragraph({ children: [new TextRun({ text: t, bold: head, size: 19 })] })],
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ tableHeader: true, children: headers.map((t) => cell(t, true)) }), ...rows.map((r) => new TableRow({ children: r.map((t) => cell(t)) }))],
  });
}

function claims(list: Claim[], sources: Source[]) {
  return list.flatMap((c) => [
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: `${c.heading}: `, bold: true, size: 22 }), new TextRun({ text: c.text, size: 22 })] }),
    p(claimLabel(c, sources), { size: 18, color: '586179' }),
  ]);
}

export async function buildDocx(plan: ExportPlan): Promise<Buffer> {
  const m = plan.stages.market.output;
  const b = plan.stages.business.output;
  const f = plan.stages.finance.output;
  const a = plan.assumptions!;
  const pr = plan.projection!;
  const t = reportText(plan);
  const sources = m.sources ?? [];

  const doc = new Document({
    creator: 'CoFound',
    title: plan.title,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [
      {
        children: [
          p('COFOUND STARTUP PLAN', { bold: true, size: 18, color: '5B4CF0' }),
          new Paragraph({ text: plan.title, heading: HeadingLevel.TITLE }),
          p(`${plan.idea.city}${plan.idea.area ? `, ${plan.idea.area}` : ''} · Prepared ${new Date(plan.updatedAt).toLocaleDateString('en-GB')} · All stages approved by the founder`, { size: 18, color: '586179' }),
          table(
            ['Break-even', 'Funding needed', `Price per ${a.unitLabel}`],
            [[pr.breakEvenMonth ? `Month ${pr.breakEvenMonth}` : 'Not within 12 months', pkr(pr.peakFundingNeed), pkr(a.pricePerUnit)]],
          ),
          h('1. Summary', HeadingLevel.HEADING_1),
          p(t.summary),
          h('2. Market research', HeadingLevel.HEADING_1),
          p(t.market),
          h('Customer groups', HeadingLevel.HEADING_2),
          ...m.segments.map((s) => bullet(`${s.name} — ${s.description}`)),
          h('Competitors', HeadingLevel.HEADING_2),
          table(['Competitor', 'What they offer', 'Price', 'Source'], m.competitors.map((c) => [c.name, c.offering, c.priceText, c.sourceId ?? 'Model estimate'])),
          h('Findings', HeadingLevel.HEADING_2),
          ...claims(m.claims, sources),
          h('3. Business plan and pricing', HeadingLevel.HEADING_1),
          p(t.business),
          h('Value proposition', HeadingLevel.HEADING_2),
          p(b.valueProposition),
          h('Offerings', HeadingLevel.HEADING_2),
          table(['Offering', 'Description', 'Price'], b.offerings.map((o) => [o.name, o.description, `${pkr(o.pricePKR)} ${o.unit}`])),
          h('Go-to-market: first three months', HeadingLevel.HEADING_2),
          ...b.goToMarket.map((g) => bullet(`${g.step}: ${g.detail}`)),
          ...claims(b.claims, sources),
          h('4. Twelve-month costs (PKR)', HeadingLevel.HEADING_1),
          p(t.finance),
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
          ),
          h('Month by month', HeadingLevel.HEADING_2),
          table(
            ['Month', 'Orders', 'Revenue', 'Costs', 'Profit', 'Cash position'],
            pr.months.map((r) => [String(r.month), String(r.units), pkr(r.revenue), pkr(r.variableCosts + r.fixedCosts), pkr(r.profit), pkr(r.cumulativeCash)]),
          ),
          h('5. Break-even and funding', HeadingLevel.HEADING_1),
          p(
            pr.breakEvenMonth
              ? `Break-even means the month when income first covers all monthly costs. With these numbers that is month ${pr.breakEvenMonth}.`
              : 'With these numbers the business does not reach break-even within 12 months.',
          ),
          p(`You need about ${pkr(pr.peakFundingNeed)} in total.${pr.fundingGap > 0 ? ` That is ${pkr(pr.fundingGap)} more than your starting budget.` : ' Your starting budget covers this.'}`),
          ...claims(f.claims, sources),
          h('6. Sources', HeadingLevel.HEADING_1),
          ...(sources.length ? sources.map((s) => bullet(`[${s.id}] ${s.title}. ${s.url} (checked ${s.checkedAt})`)) : [p('No web sources were found. Every claim is a model estimate.')]),
          new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 240 }, children: [new TextRun({ text: DISCLAIMER, italics: true, size: 18, color: '586179' })] }),
        ],
      },
    ],
  });
  return Packer.toBuffer(doc);
}
