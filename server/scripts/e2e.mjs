// End-to-end API test of the CoFound workflow in mock mode.
// Usage: start the server with MOCK_STEP_MS=30 AI_MOCK=true PORT=8799, then: node scripts/e2e.mjs
const B = process.env.API ?? 'http://localhost:8799/api';
let token = '';
const call = async (method, path, body) => {
  const r = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : { bytes: (await r.arrayBuffer()).byteLength, pages: r.headers.get('x-page-count') };
  return { status: r.status, data };
};
const wait = async (id, pred, label) => {
  for (let i = 0; i < 300; i++) {
    const { data } = await call('GET', '/plans/' + id);
    if (pred(data.plan)) return data.plan;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('timeout waiting for ' + label);
};
let failed = 0;
const ok = (c, m) => {
  console.log((c ? 'PASS ' : 'FAIL ') + m);
  if (!c) failed++;
};

console.log('AI:', (await call('GET', '/health')).data.ai);
token = (await call('POST', '/auth/guest')).data.token;

let r = await call('POST', '/plans', { idea: 'short', customers: '', city: '' });
ok(r.status === 201, 'draft saved even when incomplete');
const id = r.data.plan.id;
r = await call('POST', `/plans/${id}/start`, { consent: true });
ok(r.status === 422 && r.data.error.fields.idea, 'start blocked by server-side validation: ' + r.data.error.fields?.idea);
r = await call('PATCH', `/plans/${id}/idea`, {
  idea: 'A tiffin service that delivers home-cooked lunch to university students',
  customers: 'University students and hostel residents',
  city: 'Faisalabad',
  area: 'near GCUF',
  budget: 150000,
  price: 250,
  priceUnit: 'per lunch box',
});
ok(r.status === 200 && r.data.plan.title.startsWith('Tiffin'), 'idea updated, title: ' + r.data.plan.title);
r = await call('POST', `/plans/${id}/start`, {});
ok(r.status === 422, 'no consent -> nothing sent');
r = await call('POST', `/plans/${id}/start`, { consent: true });
ok(r.data.plan.stages.market.status === 'working', 'market agent working');
r = await call('POST', `/plans/${id}/stages/business/approve`, {});
ok(r.status === 409, 'gate: cannot approve business before it exists');

let p = await wait(id, (p) => p.stages.market.status === 'awaiting_approval', 'market');
ok(p.status === 'awaiting_approval' && p.stageLabel.startsWith('Step 1'), 'gate 1 waiting: ' + p.stageLabel);
ok(p.stages.business.status === 'not_started', 'business blocked until approval (FR-07)');
ok(p.stages.market.output.claims.every((c) => c.sourceId || c.confidence !== 'High'), 'no High-confidence claim without a source');
r = await call('POST', `/plans/${id}/stages/market/revise`, { note: 'ok' });
ok(r.status === 422, 'revision note too short rejected');
r = await call('POST', `/plans/${id}/stages/market/approve`, { note: 'Focus on students near GCUF' });
ok(r.data.plan.stages.business.status === 'working', 'approve -> business starts');

p = await wait(id, (p) => p.stages.business.status === 'awaiting_approval', 'business');
ok(p.stages.finance.status === 'not_started', 'finance blocked until approval (FR-09)');
await call('POST', `/plans/${id}/stages/business/approve`, {});
p = await wait(id, (p) => ['needs_decision', 'complete'].includes(p.status), 'finance/pm');
ok(p.status === 'needs_decision', 'PM found a disagreement: ' + p.disagreements[0]?.topic);
r = await call('GET', `/plans/${id}/export/pdf`);
ok(r.status === 409, 'download blocked while disagreement open: ' + r.data.error?.message);

const a = p.assumptions;
r = await call('POST', `/plans/${id}/assumptions/preview`, { assumptions: { ...a, pricePerUnit: 300 } });
ok(r.data.affected.length > 0, 'preview lists affected sections: ' + r.data.affected.join(', '));
r = await call('PUT', `/plans/${id}/assumptions`, { assumptions: { ...a, unitsPerWeek: -3 } });
ok(r.status === 422, 'negative orders rejected: ' + JSON.stringify(r.data.error.fields));
r = await call('PUT', `/plans/${id}/assumptions`, { assumptions: a, resolveDisagreement: { id: p.disagreements[0].id, choice: 'finance' } });
ok(r.status === 200, 'disagreement resolved');
p = await wait(id, (p) => p.status === 'complete', 'complete');
ok(p.assumptions.pricePerUnit === p.disagreements[0].resolvedValue, 'price set to the chosen value ' + p.assumptions.pricePerUnit);

r = await call('GET', `/plans/${id}/export/pdf`);
ok(r.status === 200 && r.data.bytes > 3000, `PDF ${r.data.bytes} bytes, ${r.data.pages} pages`);
r = await call('GET', `/plans/${id}/export/docx`);
ok(r.status === 200 && r.data.bytes > 3000, `DOCX ${r.data.bytes} bytes`);
r = await call('PATCH', `/plans/${id}/report/summary`, { text: 'My edited summary.' });
ok(r.data.plan.reportEdits.summary === 'My edited summary.', 'report section edit saved');
r = await call('GET', `/plans?q=tiffin`);
ok(r.data.plans.length === 1, 'search finds the plan');
r = await call('GET', `/plans?q=zzz`);
ok(r.data.plans.length === 0, 'search with no results');

// Accounts
r = await call('POST', '/auth/signup', { name: 'Hira', email: 'bad', password: 'short' });
ok(r.status === 422, 'sign-up validation: ' + JSON.stringify(r.data.error.fields));
r = await call('POST', '/auth/signup', { name: 'Hira Test', email: 'hira@example.com', password: 'plans2026' });
ok(r.status === 201 && !r.data.user.isGuest, 'guest upgraded to an account');
token = r.data.token;
r = await call('GET', '/plans');
ok(r.data.plans.length === 1, 'plans kept after sign-up');
const old = token;
await call('POST', '/auth/logout');
token = old;
r = await call('GET', '/plans');
ok(r.status === 401 && r.data.error.code === 'SESSION_EXPIRED', 'old token rejected after sign-out');
token = (await call('POST', '/auth/guest')).data.token;
r = await call('POST', '/auth/login', { email: 'hira@example.com', password: 'wrongpass1' });
ok(r.status === 401, 'wrong password: ' + r.data.error.message);
r = await call('POST', '/auth/login', { email: 'hira@example.com', password: 'plans2026' });
ok(r.status === 200, 'login ok');
token = r.data.token;

r = await call('DELETE', `/plans/${id}`);
ok(r.data.ok, 'soft delete');
r = await call('GET', '/plans');
ok(r.data.plans.length === 0, 'hidden after delete');
await call('POST', `/plans/${id}/restore`);
r = await call('GET', '/plans');
ok(r.data.plans.length === 1, 'undo restores the plan');

// Error path
r = await call('POST', '/plans', { idea: 'A cake shop [test-error] for families in Lahore', customers: 'Families', city: 'Lahore' });
const id2 = r.data.plan.id;
await call('POST', `/plans/${id2}/start`, { consent: true });
p = await wait(id2, (p) => p.stages.market.status === 'error', 'error');
ok(p.status === 'error', 'agent error state: ' + p.stages.market.error);
r = await call('POST', `/plans/${id2}/stages/market/retry`);
ok(r.data.plan.stages.market.status === 'working', 'retry restarts the agent');

r = await call('GET', '/me/settings');
ok(r.data.settings.consentEveryPlan === true, 'settings read');
r = await call('DELETE', '/me/data');
ok(r.data.deleted === 2, 'delete all my data');
await new Promise((res) => setTimeout(res, 1500)); // agents that were still running must not crash the server
r = await call('GET', '/health');
ok(r.status === 200 && r.data.ok, 'server still healthy after deleting plans mid-run');

console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
