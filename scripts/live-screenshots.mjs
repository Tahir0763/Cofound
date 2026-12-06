// Captures key screens with the REAL Gemini agents (server started with a key). Usage:
//   BASE=http://localhost:8798 node scripts/live-screenshots.mjs
import { chromium } from 'playwright';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:8787';
const OUT = path.resolve('docs/screenshots');
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const api = (method, p, body) =>
  page.evaluate(
    async ([method, p, body]) =>
      (await fetch('/api' + p, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('cofound.token') }, body: body ? JSON.stringify(body) : undefined })).json(),
    [method, p, body],
  );
const waitPlan = async (id, pred) => {
  for (let i = 0; i < 300; i++) {
    const { plan } = await api('GET', `/plans/${id}`);
    if (Object.values(plan.stages).some((s) => s.status === 'error')) throw new Error('agent stopped: ' + JSON.stringify(Object.values(plan.stages).map((s) => s.error)));
    if (pred(plan)) return plan;
    await page.waitForTimeout(1000);
  }
  throw new Error('timeout');
};
const go = async (p) => {
  await page.goto(BASE + p);
  await page.waitForFunction(() => !document.querySelector('.splash'), null, { timeout: 20000 });
  await page.waitForTimeout(900);
};
const shot = async (name) => {
  await page.screenshot({ path: path.join(OUT, name + '.png') });
  console.log('  ✓', name);
};

await page.goto(BASE + '/');
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('button', { name: 'Skip the tour' }).click();
const id = (
  await api('POST', '/plans', {
    idea: 'Home bakery that takes custom cake orders online for birthdays and family events in Lahore',
    customers: 'Working women aged 25–40 who order cakes for family events',
    city: 'Lahore',
    area: 'Gulberg and DHA',
    budget: 350000,
    price: 2400,
    priceUnit: 'per 1 kg cake',
  })
).plan.id;
await api('PATCH', `/plans/${id}`, { title: 'Home Bakery Online Orders' });
await api('POST', `/plans/${id}/start`, { consent: true });
await go(`/plans/${id}/floor`);
await page.waitForTimeout(2500);
await shot('LIVE-S-07-working');
await waitPlan(id, (p) => p.stages.market.status === 'awaiting_approval');
await go(`/plans/${id}/review`);
await shot('LIVE-S-09-market');
await go(`/plans/${id}/agents/market`);
await shot('LIVE-S-08-market');
await api('POST', `/plans/${id}/stages/market/approve`, { note: 'Focus on Gulberg and DHA' });
await waitPlan(id, (p) => p.stages.business.status === 'awaiting_approval');
await go(`/plans/${id}/review`);
await shot('LIVE-S-09-business');
await api('POST', `/plans/${id}/stages/business/approve`, {});
let plan = await waitPlan(id, (p) => ['needs_decision', 'complete'].includes(p.status));
if (plan.status === 'needs_decision') {
  await go(`/plans/${id}/assumptions`);
  await shot('LIVE-S-11-disagreement');
  await api('PUT', `/plans/${id}/assumptions`, { assumptions: plan.assumptions, resolveDisagreement: { id: plan.disagreements[0].id, choice: 'business' } });
  plan = await waitPlan(id, (p) => p.status === 'complete');
}
await go(`/plans/${id}/report`);
await shot('LIVE-S-12-report');
await page.evaluate(() => document.getElementById('finance').scrollIntoView());
await page.waitForTimeout(500);
await shot('LIVE-S-12-finance');
await browser.close();
