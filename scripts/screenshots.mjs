// Walks through every CoFound screen and state in a real browser and saves 1440×900 screenshots.
// Doubles as an end-to-end UI test: it fails loudly if a screen or state does not appear.
//
// 1. Start the server in demo mode with a fresh database:
//      cd server && AI_MOCK=true MOCK_STEP_MS=900 DB_PATH=./data-shots/cofound.db npm start
// 2. npm run build (once), then: node scripts/screenshots.mjs
// Uses the installed Microsoft Edge (or set BROWSER_CHANNEL=chrome).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:8787';
const OUT = path.resolve(process.env.OUT ?? 'docs/screenshots');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
// The demo-mode bar is dismissed once, as a user would; one figure (APP-demo-mode) shows it.
await ctx.addInitScript(() => {
  try {
    sessionStorage.setItem('cofound.demoBarHidden', '1');
  } catch {
    /* ignore */
  }
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text()) && errors.push(m.text()));

let n = 0;
const boxes = {};
const shot = async (name, opts = {}) => {
  await page.waitForTimeout(opts.wait ?? 350);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: !!opts.full });
  if (!opts.full)
    boxes[name] = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, tr.clickable, input, select, textarea, label.radio-card')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { t: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((b) => b.w > 0 && b.h > 0 && b.y < 900 && b.y + b.h > 0 && b.x < 1440),
    );
  n++;
  console.log('  ✓', name);
};
const api = (method, p, body) =>
  page.evaluate(
    async ([method, p, body]) => {
      const r = await fetch('/api' + p, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('cofound.token') }, body: body ? JSON.stringify(body) : undefined });
      return r.json();
    },
    [method, p, body],
  );
const waitPlan = async (id, pred, label) => {
  for (let i = 0; i < 200; i++) {
    const { plan } = await api('GET', `/plans/${id}`);
    if (pred(plan)) return plan;
    await page.waitForTimeout(250);
  }
  throw new Error('Timed out waiting for ' + label);
};
const go = async (p) => {
  await page.goto(BASE + p);
  await page.waitForFunction(() => !document.querySelector('.splash'), null, { timeout: 15000 });
  await page.waitForTimeout(500);
};
const delay = (pattern, ms) => page.route(pattern, async (r) => { await new Promise((res) => setTimeout(res, ms)); await r.continue().catch(() => {}); });
const fail = (pattern, status = 500, message = 'Something went wrong on our side. Your saved work is safe. Try again in a moment.') =>
  page.route(pattern, (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: { code: 'SERVER', message } }) }));

console.log('S-01 Splash');
await delay('**/api/health', 1800);
await page.goto(BASE + '/');
await page.waitForTimeout(500);
await shot('S-01-loading', { wait: 0 });
await page.unroute('**/api/health');
await page.getByRole('button', { name: 'Continue' }).waitFor();
await page.waitForFunction(() => !document.querySelector('.btn-primary[disabled]'));
await shot('S-01-default');

console.log('S-02 Onboarding');
await page.getByRole('button', { name: 'Continue' }).click();
for (let i = 1; i <= 4; i++) {
  await shot(`S-02-step${i}`);
  if (i < 4) await page.getByRole('button', { name: 'Next' }).click();
}
await page.getByRole('button', { name: 'Start planning' }).click();
await page.getByText('No plans yet').waitFor();

console.log('S-04 Home (empty)');
await shot('S-04-empty');

console.log('S-05 Idea Input');
await page.getByRole('link', { name: 'New Plan' }).first().click();
await page.locator('#f-idea').waitFor();
await shot('S-05-default');
await page.getByRole('button', { name: 'Continue' }).click();
await shot('S-05-error');
await page.locator('#f-idea').fill('Home bakery that takes custom cake orders online for birthdays and family events in Lahore');
await page.locator('#f-customers').fill('Working women aged 25–40 who order cakes for family events');
await page.locator('#f-city').selectOption('Lahore');
await page.locator('#f-area').fill('Gulberg and DHA');
await page.locator('#f-budget').fill('3.5 lakh');
await page.locator('#f-price').fill('2400');
await page.locator('#f-unit').fill('1 kg cake');
await page.locator('#f-budget').focus();
await shot('S-05-filled');
await page.getByRole('button', { name: 'Save draft' }).click();
await page.getByText('Draft saved. It’s on My Plans').waitFor();
await shot('S-05-draft-saved');
const bakeryId = page.url().match(/plans\/([^/]+)\//)[1];
await api('PATCH', `/plans/${bakeryId}`, { title: 'Home Bakery Online Orders' });

console.log('S-06 AI Consent');
await go(`/plans/${bakeryId}/consent`);
await page.getByRole('button', { name: 'Allow and Start' }).waitFor();
await shot('S-06-default');
await page.route('**/start', (r) => r.abort('internetdisconnected'));
await page.getByRole('button', { name: 'Allow and Start' }).click();
await page.getByText('Can’t start your AI teammates').waitFor();
await shot('S-06-error');
await page.unroute('**/start');
await delay('**/start', 2500);
await page.getByRole('button', { name: 'Allow and Start' }).click();
await shot('S-06-loading', { wait: 400 });
await page.unroute('**/start');

console.log('S-07 Team Floor & S-08 Agent Office');
await page.waitForURL(/floor/);
await page.waitForTimeout(1600);
await shot('S-07-working');
await page.getByRole('button', { name: /Market Research Agent: working/ }).click();
await shot('S-08-working', { wait: 700 });
await waitPlan(bakeryId, (p) => p.status === 'awaiting_approval', 'bakery gate 1');
await page.waitForTimeout(1300);
await shot('S-08-default');
await go(`/plans/${bakeryId}/agents/business`);
await shot('S-08-not-started');
await go(`/plans/${bakeryId}/floor`);
await shot('S-07-waiting', { wait: 900 });

console.log('S-09 Review and Approve');
await page.getByRole('button', { name: 'Review' }).click();
await page.getByRole('heading', { name: /Review and Approve: Market Research/ }).waitFor();
await shot('S-09-default');
await shot('S-09-full', { full: true });
await page.getByRole('button', { name: 'Approve', exact: true }).click();
await shot('S-09-confirm');
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'Request revision' }).click();
await page.getByRole('button', { name: 'Send to agent' }).click();
await shot('S-09-revise-error');
await page.keyboard.press('Escape');

console.log('S-10 Sources and Confidence');
await page.locator('.badge-source').first().click();
await page.getByRole('heading', { name: 'Sources and Confidence' }).waitFor();
await shot('S-10-default');
await go(`/plans/${bakeryId}/review`);
await page.locator('.badge-estimate').first().click();
await page.getByRole('heading', { name: 'Sources and Confidence' }).waitFor();
await shot('S-10-estimate');

console.log('S-09 approval error');
await go(`/plans/${bakeryId}/review`);
await fail('**/approve');
await page.getByRole('button', { name: 'Approve', exact: true }).click();
await page.getByRole('button', { name: /Approve and start/ }).click();
await page.getByText('Couldn’t save your approval').first().waitFor();
await shot('S-09-error');
await page.unroute('**/approve');

console.log('Tiffin plan: full pipeline');
const tiffin = (
  await api('POST', '/plans', {
    idea: 'A tiffin service that delivers home-cooked lunch to university students in Faisalabad',
    customers: 'University students and hostel residents near campus',
    city: 'Faisalabad',
    area: 'near GCUF',
    budget: 150000,
    price: 250,
    priceUnit: 'per lunch box',
  })
).plan.id;
await api('PATCH', `/plans/${tiffin}`, { title: 'Student Tiffin Service' });
await api('POST', `/plans/${tiffin}/start`, { consent: true });
await waitPlan(tiffin, (p) => p.stages.market.status === 'awaiting_approval', 'tiffin gate 1');
await api('POST', `/plans/${tiffin}/stages/market/approve`, { note: 'Focus on hostels near GCUF' });
await go(`/plans/${tiffin}/floor`);
await shot('S-07-business-working', { wait: 600 });
await waitPlan(tiffin, (p) => p.stages.business.status === 'awaiting_approval', 'tiffin gate 2');
await go(`/plans/${tiffin}/review`);
await shot('S-09-business-gate');
await api('POST', `/plans/${tiffin}/stages/business/approve`, {});
await waitPlan(tiffin, (p) => p.status === 'needs_decision', 'tiffin disagreement');

await go(`/plans/${tiffin}/floor`);
await shot('S-07-disagreement', { wait: 1000 });
await go(`/plans/${tiffin}/review`);
await shot('S-09-empty');
await go(`/plans/${tiffin}/report`);
await shot('S-12-not-ready');
await go(`/plans/${tiffin}/agents/pm`);
await shot('S-08-pm');

console.log('S-11 Assumption Editor');
await go(`/plans/${tiffin}/assumptions`);
await page.getByText('Your teammates disagree').first().waitFor();
await shot('S-11-default');
await page.getByRole('button', { name: 'Save and settle' }).click();
await shot('S-11-choice-error');
await page.locator('#as-unitsPerWeek').fill('-5');
await page.locator('#as-unitsPerWeek').blur();
await shot('S-11-validation');
await page.locator('#as-unitsPerWeek').fill('110');
await page.locator('label.radio-card').nth(1).click();
await page.waitForTimeout(900);
await shot('S-11-preview');
await page.getByRole('link', { name: 'My Plans' }).first().click();
await page.getByText('Discard your changes?').waitFor();
await shot('S-11-unsaved');
await page.getByRole('button', { name: 'Keep editing' }).click();
await page.getByRole('button', { name: 'Save and settle' }).click();
await page.waitForURL(/floor/);
await go(`/plans/${tiffin}/report`);
await shot('S-12-loading', { wait: 150 });
await waitPlan(tiffin, (p) => p.status === 'complete', 'tiffin complete');
await go(`/plans/${tiffin}/floor`);
await shot('S-07-complete', { wait: 900 });

console.log('S-12 Report');
await go(`/plans/${tiffin}/report`);
await page.getByRole('heading', { name: 'Student Tiffin Service' }).waitFor();
await shot('S-12-default');
await shot('S-12-full', { full: true });
await page.locator('#finance').scrollIntoViewIfNeeded();
await page.evaluate(() => document.getElementById('finance').scrollIntoView());
await page.locator('.chart g[tabindex]').nth(5).hover();
await shot('S-12-chart');
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole('button', { name: 'Edit section' }).first().click();
await shot('S-12-edit');
await page.getByRole('button', { name: 'Cancel' }).first().click();

console.log('S-13 Download');
await delay('**/export/pdf', 2000);
await page.getByRole('button', { name: 'Download PDF' }).click();
await shot('S-13-loading', { wait: 600 });
await page.unroute('**/export/pdf');
await page.getByText('Your PDF is saved').waitFor();
await shot('S-13-default');
await fail('**/export/pdf');
await go(`/plans/${tiffin}/report`);
await page.getByRole('button', { name: 'Download PDF' }).click();
await page.getByText('Couldn’t create the PDF').waitFor();
await shot('S-13-error');
await page.unroute('**/export/pdf');

console.log('Agent error state');
const broken = (await api('POST', '/plans', { idea: 'A cupcake stall [test-error] for school events in Multan', customers: 'Parents and schools', city: 'Multan' })).plan.id;
await api('POST', `/plans/${broken}/start`, { consent: true });
await waitPlan(broken, (p) => p.status === 'error', 'agent error');
await go(`/plans/${broken}/floor`);
await shot('S-07-error', { wait: 900 });
await api('DELETE', `/plans/${broken}`);

console.log('S-04 Home');
await api('POST', '/plans', { idea: 'Weekend baking classes for teenagers', customers: 'Teenagers and their parents', city: 'Lahore' }).then((r) => api('PATCH', `/plans/${r.plan.id}`, { title: 'Weekend Baking Classes' }));
await go('/plans');
await page.getByRole('heading', { name: /Your plans/ }).waitFor();
await shot('S-04-default');
await page.locator('#plan-search').fill('pizza');
await shot('S-04-no-results');
await page.locator('#plan-search').fill('');
await page.getByRole('button', { name: /More actions for Weekend Baking Classes/ }).click();
await shot('S-04-menu');
await page.getByRole('menuitem', { name: 'Delete' }).click();
await shot('S-04-delete-confirm');
await page.getByRole('button', { name: 'Delete plan' }).click();
await page.getByText('was deleted').waitFor();
await shot('S-04-undo-toast');
await page.getByRole('button', { name: 'Undo' }).click();
await page.getByText('is back').waitFor();
await delay('**/api/plans', 2500);
await go('/settings');
await go('/plans');
await shot('S-04-loading', { wait: 200 });
await page.unroute('**/api/plans');
await fail('**/api/plans');
await go('/settings');
await go('/plans');
await page.getByText('Couldn’t load your plans').first().waitFor();
await shot('S-04-error');
await page.unroute('**/api/plans');

console.log('S-14 Settings and Help');
await go('/settings?tab=privacy');
await shot('S-14-default');
await page.getByRole('button', { name: 'Delete all my data' }).click();
await shot('S-14-delete-confirm');
await page.keyboard.press('Escape');
await go('/settings?tab=help');
await shot('S-14-help');
await go('/settings?tab=profile');
await shot('S-14-profile-guest');

console.log('App-wide: offline');
await go('/settings');
await ctx.setOffline(true);
await page.evaluate(() => window.dispatchEvent(new Event('offline')));
await page.getByRole('link', { name: 'My Plans' }).first().click();
await page.getByText('You’re offline').waitFor();
await shot('APP-offline', { wait: 800 });
await ctx.setOffline(false);
await page.evaluate(() => window.dispatchEvent(new Event('online')));

console.log('S-03 Sign in / Sign up');
await go('/signin');
await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
await shot('S-03-error');
await page.getByRole('tab', { name: 'Create account' }).click();
await page.locator('#auth-name').fill('Hira Ahmed');
await page.locator('#auth-email').fill('hira.ahmed@example.com');
await page.locator('#auth-password').fill('Plans2026');
await shot('S-03-signup');
await page.getByRole('button', { name: 'Create account', exact: true }).last().click();
await page.waitForURL(/\/plans$/);
await shot('S-04-signed-in', { wait: 900 });
await go('/settings?tab=profile');
await shot('S-14-profile');
await page.getByRole('button', { name: 'Sign out' }).click();
await page.waitForURL(/\/plans$/);
await go('/signin');
await shot('S-03-default');
await page.locator('#auth-email').fill('hira.ahmed@example.com');
await page.locator('#auth-password').fill('wrongpass1');
await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
await page.getByText('Email or password is wrong').first().waitFor();
await shot('S-03-wrong-password');
await page.getByRole('button', { name: 'Forgot password?' }).click();
await shot('S-03-forgot');
await page.locator('#auth-password').fill('Plans2026');
await delay('**/auth/login', 1800);
await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
await shot('S-03-loading', { wait: 400 });
await page.unroute('**/auth/login');
await page.waitForURL(/\/plans$/);

console.log('App-wide: session expired');
await page.evaluate(() => localStorage.setItem('cofound.token', 'expired.token.value'));
await go('/settings');
await page.getByText('Your session has ended').waitFor();
await shot('APP-session-expired');
await page.getByRole('button', { name: 'Sign in again' }).click();
await page.waitForURL(/signin/);
await shot('S-03-expired');

console.log('App-wide: permission denied');
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx2.addInitScript(() => {
  class N { static permission = 'denied'; static requestPermission = async () => 'denied'; }
  window.Notification = N;
});
const p2 = await ctx2.newPage();
await p2.goto(BASE + '/settings?tab=preferences');
await p2.getByText('Notify me when a stage needs me').waitFor();
await p2.getByText('Notify me when a stage needs me').click();
await p2.getByText('Notifications are blocked').waitFor();
await p2.screenshot({ path: path.join(OUT, 'APP-permission-denied.png') });
console.log('  ✓ APP-permission-denied');
await ctx2.close();

console.log('App-wide: demo mode bar');
{
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await c.newPage();
  await pg.goto(BASE + '/');
  await pg.getByRole('button', { name: 'Continue' }).click();
  await pg.getByRole('button', { name: 'Skip the tour' }).click();
  await pg.getByText('Demo mode:').waitFor();
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'APP-demo-mode.png') });
  console.log('  ✓ APP-demo-mode');
  await c.close();
}

console.log('App-wide: server error at start-up');
const ctx3 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p3 = await ctx3.newPage();
await p3.route('**/api/health', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'SERVER', message: 'CoFound’s server is not responding. Your saved plans are safe.' } }) }));
await p3.goto(BASE + '/');
await p3.getByText('Try again').waitFor();
await p3.screenshot({ path: path.join(OUT, 'S-01-error.png') });
console.log('  ✓ S-01-error');
await ctx3.close();

console.log('Design alternatives (B versions)');
await go('/lab/design-system');
await page.screenshot({ path: path.join(OUT, 'DS-style-guide.png'), fullPage: true });
for (const k of ['home-b', 'idea-b', 'review-b', 'floor-b']) {
  await go('/lab/' + k);
  await shot('ALT-' + k);
}

console.log('S-03 locked (rate limit)');
await page.evaluate(() => localStorage.removeItem('cofound.token'));
await page.goto(BASE + '/signin');
await page.locator('#auth-email').waitFor();
for (let i = 0; i < 6; i++) {
  await page.locator('#auth-email').fill('hira.ahmed@example.com');
  await page.locator('#auth-password').fill('wrong-' + i + 'x');
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
  await page.waitForTimeout(500);
}
await page.getByText('Too many wrong attempts').waitFor();
await shot('S-03-locked');

await browser.close();
fs.writeFileSync(path.join(OUT, 'boxes.json'), JSON.stringify(boxes));
console.log(`\n${n + 3} screenshots in ${OUT}`);
if (errors.length) {
  console.log('Page errors:', errors);
  process.exit(1);
}
