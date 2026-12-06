// Runs one full plan against the real Gemini API and prints what each agent produced.
// Start the server with a key (server/.env), then: node scripts/live-check.mjs
const B = process.env.API ?? 'http://localhost:8787/api';
let token = '';
const call = async (method, path, body) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, data: ct.includes('json') ? await r.json() : { bytes: (await r.arrayBuffer()).byteLength, pages: r.headers.get('x-page-count') } };
};
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
const wait = async (id, pred, label) => {
  for (let i = 0; i < 600; i++) {
    const { data } = await call('GET', '/plans/' + id);
    const p = data.plan;
    const failed = Object.entries(p.stages).find(([, s]) => s.status === 'error');
    if (failed) throw new Error(`${failed[0]} stopped: ${failed[1].error}`);
    if (pred(p)) return p;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('timeout ' + label);
};

console.log('health:', (await call('GET', '/health')).data.ai);
token = (await call('POST', '/auth/guest')).data.token;
const idea = {
  idea: 'A tiffin service that delivers home-cooked lunch to university students in Faisalabad',
  customers: 'University students and hostel residents near campus',
  city: 'Faisalabad',
  area: 'near GCUF',
  budget: 150000,
  price: 250,
  priceUnit: 'per lunch box',
};
const id = (await call('POST', '/plans', idea)).data.plan.id;
await call('PATCH', `/plans/${id}`, { title: 'Student Tiffin Service' });
await call('POST', `/plans/${id}/start`, { consent: true });

let p = await wait(id, (p) => p.stages.market.status === 'awaiting_approval', 'market');
const m = p.stages.market.output;
console.log(`\n[${secs()}] MARKET RESEARCH — demo flag: ${!!m.demo}`);
console.log(' summary:', m.summary);
console.log(' sources:', m.sources.length, m.sources.slice(0, 4).map((s) => s.title).join(' | '));
console.log(' competitors:', m.competitors.map((c) => `${c.name} (${c.priceText})`).join('; '));
for (const c of m.claims) console.log(`  - [${c.confidence}${c.sourceId ? ' ' + c.sourceId : ' estimate'}] ${c.heading}: ${c.text}`);

await call('POST', `/plans/${id}/stages/market/approve`, { note: 'Focus on hostels near GCUF' });
p = await wait(id, (p) => p.stages.business.status === 'awaiting_approval', 'business');
const b = p.stages.business.output;
console.log(`\n[${secs()}] BUSINESS PLAN\n value proposition:`, b.valueProposition);
console.log(' offerings:', b.offerings.map((o) => `${o.name} PKR ${o.pricePKR} ${o.unit}`).join('; '));

await call('POST', `/plans/${id}/stages/business/approve`, {});
p = await wait(id, (p) => ['needs_decision', 'complete'].includes(p.status), 'finance');
console.log(`\n[${secs()}] FINANCE — status ${p.status}`);
console.log(' assumptions:', JSON.stringify(p.assumptions));
console.log(' break-even month:', p.projection.breakEvenMonth, '| funding needed PKR', p.projection.peakFundingNeed);
if (p.status === 'needs_decision') {
  const d = p.disagreements[0];
  console.log(' disagreement:', d.topic, d.positions.map((x) => `${x.agent} ${x.value}`).join(' vs '));
  await call('PUT', `/plans/${id}/assumptions`, { assumptions: p.assumptions, resolveDisagreement: { id: d.id, choice: 'business' } });
  p = await wait(id, (p) => p.status === 'complete', 'pm');
}
console.log(`\n[${secs()}] PM SUMMARY:`, p.stages.pm.output.executiveSummary);
const pdf = await call('GET', `/plans/${id}/export/pdf`);
console.log(`\nPDF: ${pdf.status} ${pdf.data.bytes} bytes, ${pdf.data.pages} pages · total ${secs()}`);
console.log('model used:', (await call('GET', '/health')).data.ai.model);
