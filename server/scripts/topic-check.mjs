// Live relevance check: runs market research + business plan for very different ideas and prints what came back.
const B = process.env.API ?? 'http://localhost:8798/api';
const ideas = [
  { idea: 'A mobile bridal makeup service that visits brides at home for mehndi and wedding days', customers: 'Brides and their families', city: 'Lahore', area: 'Johar Town', budget: 200000, price: 30000, priceUnit: 'per bridal look' },
  { idea: 'A mobile app that helps university students find and share second-hand textbooks on campus', customers: 'University students in Islamabad', city: 'Islamabad', budget: 300000 },
];
let token = (await (await fetch(B + '/auth/guest', { method: 'POST' })).json()).token;
const call = async (m, p, body) => (await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined })).json();
await Promise.all(
  ideas.map(async (idea) => {
    const t0 = Date.now();
    const id = (await call('POST', '/plans', idea)).plan.id;
    await call('POST', `/plans/${id}/start`, { consent: true });
    let p;
    for (;;) {
      p = (await call('GET', `/plans/${id}`)).plan;
      if (p.stages.market.status === 'awaiting_approval' || p.stages.market.status === 'error') break;
      await new Promise((r) => setTimeout(r, 1500));
    }
    if (p.stages.market.status === 'error') return console.log('ERROR', p.stages.market.error);
    await call('POST', `/plans/${id}/stages/market/approve`, {});
    for (;;) {
      p = (await call('GET', `/plans/${id}`)).plan;
      if (['awaiting_approval', 'error'].includes(p.stages.business.status)) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
    const m = p.stages.market.output, b = p.stages.business.output;
    console.log(`\n=== ${idea.idea.slice(0, 60)}… (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    console.log('MARKET:', m.summary);
    console.log('COMPETITORS:', m.competitors.map((c) => `${c.name} (${c.priceText})`).join('; '));
    console.log('VALUE PROP:', b?.valueProposition);
    console.log('OFFERINGS:', b?.offerings.map((o) => `${o.name} PKR ${o.pricePKR} ${o.unit}`).join('; '));
  }),
);
