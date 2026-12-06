// Smoke test for the desktop app: node scripts/desktop-smoke.mjs <path-to-desktop-dir-or-exe> <screenshot.png>
import { _electron as electron } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const target = path.resolve(process.argv[2] ?? 'desktop');
const shotPath = process.argv[3] ?? 'desktop-smoke.png';
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cofound-smoke-'));
const isExe = target.endsWith('.exe');
const app = await electron.launch({
  ...(isExe
    ? { executablePath: target, args: [`--user-data-dir=${userData}`] }
    : { executablePath: path.join(target, 'node_modules', 'electron', 'dist', 'electron.exe'), args: [target, `--user-data-dir=${userData}`] }),
  env: { ...process.env, MOCK_STEP_MS: '150' },
  timeout: 60000,
});
const ok = (c, m) => {
  console.log((c ? 'PASS ' : 'FAIL ') + m);
  if (!c) process.exitCode = 1;
};
const win = await app.firstWindow();
await win.waitForLoadState('domcontentloaded');
ok((await win.title()).includes('CoFound'), 'native window opened: ' + (await win.title()));
await win.getByRole('button', { name: 'Continue' }).waitFor({ timeout: 30000 });
await win.waitForFunction(() => !document.querySelector('.btn-primary[disabled]'));
ok(true, 'built-in server answered and splash checks passed');
await win.getByRole('button', { name: 'Continue' }).click();
await win.getByRole('button', { name: 'Skip the tour' }).click();
await win.getByRole('link', { name: 'New Plan' }).first().click();
await win.locator('#f-idea').fill('A tiffin service that delivers home-cooked lunch to students in Faisalabad');
await win.locator('#f-customers').fill('University students');
await win.locator('#f-city').selectOption('Faisalabad');
await win.getByRole('button', { name: 'Continue' }).click();
await win.getByRole('button', { name: 'Allow and Start' }).click();
await win.waitForURL(/floor/);
await win.getByRole('button', { name: 'Review' }).waitFor({ timeout: 30000 });
ok(true, 'agents ran and approval gate 1 is waiting');
await win.waitForTimeout(800);
await win.screenshot({ path: shotPath });
const plans = await win.evaluate(async () => (await (await fetch('/api/plans', { headers: { Authorization: 'Bearer ' + localStorage.getItem('cofound.token') } })).json()).plans.length);
ok(plans >= 1, `plan saved in the local database (${plans})`);
ok(fs.existsSync(path.join(userData, 'cofound.db')), 'database file created in the app-data folder');
ok(fs.existsSync(path.join(userData, 'session.secret')), 'session secret stored in the app-data folder');
await app.close();
fs.rmSync(userData, { recursive: true, force: true });
