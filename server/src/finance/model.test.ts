import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, affectedSections } from './model.js';
import type { Assumptions } from '../types.js';

const base: Assumptions = {
  pricePerUnit: 250,
  unitLabel: 'lunch box',
  unitsPerWeek: 100,
  monthlyGrowthPct: 0,
  variableCostPerUnit: 120,
  deliveryCostPerUnit: 30,
  fixedMonthly: [{ label: 'Kitchen rent', amount: 30000 }],
  startupCosts: [{ label: 'Equipment', amount: 60000 }],
  startingBudget: 50000,
};

test('flat month: units, revenue and profit add up', () => {
  const p = project(base);
  const m1 = p.months[0];
  assert.equal(m1.units, 433); // 100 * 52/12
  assert.equal(m1.revenue, 433 * 250);
  assert.equal(m1.profit, 433 * 250 - 433 * 150 - 30000);
  assert.equal(p.marginPerUnit, 100);
  assert.equal(p.breakEvenMonth, 1);
});

test('funding need covers startup costs and early losses', () => {
  const p = project({ ...base, unitsPerWeek: 40, monthlyGrowthPct: 15 });
  assert.ok(p.months[0].profit < 0);
  assert.ok(p.breakEvenMonth !== null && p.breakEvenMonth > 1);
  assert.ok(p.peakFundingNeed > 60000);
  assert.equal(p.fundingGap, p.peakFundingNeed - 50000);
});

test('never breaks even when every unit loses money', () => {
  const p = project({ ...base, pricePerUnit: 100 });
  assert.equal(p.breakEvenMonth, null);
  assert.equal(p.paybackMonth, null);
});

test('affected sections lists pricing only when price changes', () => {
  assert.deepEqual(affectedSections(base, base), []);
  assert.ok(affectedSections(base, { ...base, pricePerUnit: 300 }).includes('Business plan and pricing'));
  assert.ok(!affectedSections(base, { ...base, unitsPerWeek: 120 }).includes('Business plan and pricing'));
});
