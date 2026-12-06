import type { Assumptions, MonthRow, Projection } from '../types.js';

const WEEKS_PER_MONTH = 52 / 12;

const sum = (lines: { amount: number }[]) => lines.reduce((t, l) => t + (Number(l.amount) || 0), 0);
const round = (n: number) => Math.round(n);

/**
 * Twelve-month projection in PKR. Pure function: the same assumptions always give the same numbers,
 * so edits in the Assumption Editor can be previewed before saving (US-07).
 */
export function project(a: Assumptions): Projection {
  const fixed = sum(a.fixedMonthly);
  const startup = sum(a.startupCosts);
  const unitCost = a.variableCostPerUnit + a.deliveryCostPerUnit;
  const growth = 1 + a.monthlyGrowthPct / 100;

  const months: MonthRow[] = [];
  let cumulative = -startup;
  let lowest = cumulative;
  let breakEvenMonth: number | null = null;
  let paybackMonth: number | null = null;

  for (let m = 1; m <= 12; m++) {
    const units = round(a.unitsPerWeek * WEEKS_PER_MONTH * Math.pow(growth, m - 1));
    const revenue = units * a.pricePerUnit;
    const variableCosts = units * unitCost;
    const profit = revenue - variableCosts - fixed;
    cumulative += profit;
    lowest = Math.min(lowest, cumulative);
    if (breakEvenMonth === null && profit >= 0) breakEvenMonth = m;
    if (paybackMonth === null && cumulative >= 0) paybackMonth = m;
    months.push({
      month: m,
      units,
      revenue: round(revenue),
      variableCosts: round(variableCosts),
      fixedCosts: round(fixed),
      profit: round(profit),
      cumulativeCash: round(cumulative),
    });
  }

  const peakFundingNeed = round(Math.max(0, -lowest));
  return {
    months,
    breakEvenMonth,
    paybackMonth,
    peakFundingNeed,
    fundingGap: Math.max(0, peakFundingNeed - round(a.startingBudget)),
    totalRevenue: months.reduce((t, r) => t + r.revenue, 0),
    totalProfit: months.reduce((t, r) => t + r.profit, 0),
    marginPerUnit: round(a.pricePerUnit - unitCost),
  };
}

/** Which report sections change when assumptions change (shown before saving). */
export function affectedSections(before: Assumptions, after: Assumptions): string[] {
  const out = new Set<string>();
  if (before.pricePerUnit !== after.pricePerUnit) out.add('Business plan and pricing');
  const changed = JSON.stringify(before) !== JSON.stringify(after);
  if (changed) {
    out.add('Twelve-month costs (PKR)');
    out.add('Break-even and funding');
    out.add('Summary');
  }
  return [...out];
}
