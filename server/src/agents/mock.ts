import type { Assumptions, BusinessOutput, FinanceOutput, Idea, MarketOutput, PmOutput, Projection, Source } from '../types.js';
import type { Progress } from './agents.js';
import { config } from '../config.js';

/**
 * Mock mode: realistic sample output shaped by the founder's own idea, used when no Gemini key is set.
 * Every mock output carries demo: true so the UI labels it "Demo data" — it is never presented as real research.
 */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const r10 = (n: number) => Math.round(n / 10) * 10;
const today = () => new Date().toISOString().slice(0, 10);
const pkr = (n: number) => `PKR ${n.toLocaleString('en-PK')}`;

type Kind = 'bakery' | 'food' | 'beauty' | 'fashion' | 'education' | 'fitness' | 'health' | 'tech' | 'transport' | 'agri' | 'events' | 'craft' | 'cleaning' | 'repair' | 'retail' | 'service';

/** Demo mode only: pick the closest business type so sample numbers at least fit the idea. */
const RULES: [Kind, RegExp][] = [
  ['bakery', /cake|bak|cupcake|brownie|dessert|cookie|pastr/],
  ['food', /tiffin|lunch|meal|food|kitchen|cafe|restaurant|catering|biryani|cook|dhaba|juice|tea stall|chai|burger|pizza/],
  ['beauty', /salon|makeup|beauty|spa|parlou?r|bridal|hair|skin|nail|mehndi/],
  ['fashion', /cloth|fashion|boutique|stitch|tailor|dress|shirt|abaya|apparel|lawn|shoe/],
  ['education', /tutor|tuition|class|course|academy|teach|coach|lesson|school|quran|language/],
  ['fitness', /gym|fitness|yoga|workout|trainer|sports|cricket|football|swim/],
  ['health', /clinic|pharmacy|health|medical|doctor|physio|dental|nurs|lab test|therapy/],
  ['tech', /app|software|website|platform|saas|digital|ai|mobile app|portal|marketplace|e-?commerce/],
  ['transport', /ride|transport|courier|logistics|rickshaw|truck|bike|delivery service|parcel|cargo/],
  ['agri', /farm|dairy|milk|organic|poultry|agri|vegetable|fruit|crop|fish|honey|goat/],
  ['events', /event|wedding|photograph|decor|party|mehfil|videograph/],
  ['craft', /handicraft|jewel|candle|art|pottery|handmade|embroider|soap|resin|crochet/],
  ['cleaning', /laundry|cleaning|dry ?clean|wash|ironing|pest/],
  ['repair', /repair|mechanic|electronics|ac service|plumb|electrician|fix/],
  ['retail', /shop|store|grocery|mart|retail|kiryana|wholesale|stationery/],
];

function kindOf(idea: Idea): Kind {
  const t = `${idea.idea} ${idea.customers}`.toLowerCase();
  return RULES.find(([, r]) => r.test(t))?.[0] ?? 'service';
}

const PROFILE: Record<Kind, { unit: string; price: number; unitCost: number; delivery: number; perWeek: number; label: string; channel: string }> = {
  food: { unit: 'meal box', price: 280, unitCost: 140, delivery: 35, perWeek: 90, label: 'home tiffin and meal-box sellers', channel: 'WhatsApp groups and Facebook community pages' },
  bakery: { unit: '1 kg cake', price: 2400, unitCost: 1150, delivery: 250, perWeek: 9, label: 'home bakers selling on Instagram', channel: 'Instagram and WhatsApp catalogue' },
  beauty: { unit: 'appointment', price: 3500, unitCost: 900, delivery: 300, perWeek: 10, label: 'home salons and bridal makeup artists', channel: 'Instagram before/after posts and WhatsApp bookings' },
  fashion: { unit: 'outfit', price: 4200, unitCost: 2300, delivery: 250, perWeek: 12, label: 'Instagram boutiques and local stitching shops', channel: 'Instagram reels and WhatsApp catalogue' },
  education: { unit: 'monthly seat', price: 6000, unitCost: 600, delivery: 0, perWeek: 4, label: 'home tutors and small academies', channel: 'school WhatsApp groups and Facebook parent groups' },
  fitness: { unit: 'monthly membership', price: 4000, unitCost: 500, delivery: 0, perWeek: 5, label: 'neighbourhood gyms and personal trainers', channel: 'Instagram workout reels and free trial weeks' },
  health: { unit: 'consultation', price: 1500, unitCost: 350, delivery: 0, perWeek: 25, label: 'nearby clinics and online consultation services', channel: 'Google Maps listing and patient referrals' },
  tech: { unit: 'monthly subscription', price: 1500, unitCost: 250, delivery: 0, perWeek: 15, label: 'local apps, WhatsApp-based services and bigger national platforms', channel: 'LinkedIn, Facebook groups and a free trial' },
  transport: { unit: 'trip', price: 450, unitCost: 220, delivery: 0, perWeek: 120, label: 'ride-hailing apps, local courier companies and private vans', channel: 'WhatsApp, Facebook Marketplace and shop partnerships' },
  agri: { unit: 'kg', price: 320, unitCost: 190, delivery: 30, perWeek: 150, label: 'local farms, mandi traders and online grocery sellers', channel: 'WhatsApp subscription lists and neighbourhood stalls' },
  events: { unit: 'event booking', price: 45000, unitCost: 21000, delivery: 2000, perWeek: 1, label: 'event planners, photographers and decor companies', channel: 'Instagram portfolio and wedding Facebook groups' },
  craft: { unit: 'piece', price: 1800, unitCost: 700, delivery: 250, perWeek: 15, label: 'handmade sellers on Instagram, Daraz and craft fairs', channel: 'Instagram shop and seasonal craft bazaars' },
  cleaning: { unit: 'order', price: 900, unitCost: 300, delivery: 100, perWeek: 40, label: 'local laundries and cleaning services', channel: 'pickup flyers in apartment buildings and WhatsApp' },
  repair: { unit: 'repair job', price: 2500, unitCost: 900, delivery: 0, perWeek: 18, label: 'market repair shops and freelance technicians', channel: 'Google Maps listing and word of mouth' },
  retail: { unit: 'order', price: 1200, unitCost: 850, delivery: 80, perWeek: 70, label: 'nearby shops, marts and online stores', channel: 'WhatsApp ordering and home delivery in the area' },
  service: { unit: 'order', price: 1500, unitCost: 650, delivery: 100, perWeek: 20, label: 'local providers listed on Facebook and OLX', channel: 'Facebook pages and Google Business Profile' },
};

const SOURCES = (): Source[] => [
  { id: 'S1', title: 'SMEDA — Pre-feasibility studies for small businesses (sample source, demo mode)', url: 'https://smeda.org.pk/', checkedAt: today() },
  { id: 'S2', title: 'Pakistan Bureau of Statistics — prices and household data (sample source, demo mode)', url: 'https://www.pbs.gov.pk/', checkedAt: today() },
];

async function steps(progress: Progress, msgs: string[]) {
  for (let i = 0; i < msgs.length; i++) {
    progress(i + 1, msgs.length, msgs[i]);
    await sleep(config.mockStepMs);
  }
}

export async function mockMarket(idea: Idea, note: string | null, progress: Progress): Promise<MarketOutput & { demo: true }> {
  if (/\[test-error\]/i.test(idea.idea) && !note) {
    await steps(progress, ['Reading your idea and city', `Searching the web for competitors and prices in ${idea.city}`]);
    throw new Error('Could not reach the AI service. Check the internet connection and try again.');
  }
  const k = kindOf(idea);
  const p = PROFILE[k];
  const unit = idea.priceUnit?.replace(/^per\s+/i, '') || p.unit;
  const base = idea.price || p.price;
  const low = r10(base * 0.8);
  const high = r10(base * 1.15);
  const place = idea.area ? `${idea.area}, ${idea.city}` : idea.city;
  await steps(progress, [
    'Reading your idea and city',
    `Searching the web for competitors and prices in ${idea.city}`,
    'Comparing competitor prices and customer groups',
    'Estimating weekly demand',
  ]);
  return {
    demo: true,
    summary: `There are several ${p.label} in ${place}, priced around ${pkr(low)}–${pkr(high)} per ${unit}. Your main customers are ${idea.customers.toLowerCase()}, who care most about reliability and price. Demand of about ${p.perWeek} ${unit}s a week in the first month is a model estimate.${note ? ` Revised as you asked: ${note}` : ''}`,
    steps: ['Read your idea, customers and city.', 'Searched for similar sellers and kept 2 sources.', 'Compared competitor offers and prices.', 'Estimated demand for your first year.'],
    segments: [
      { name: idea.customers.slice(0, 60), description: 'Your main group: they buy often and compare prices with friends.' },
      { name: 'Small offices and hostels nearby', description: 'Order in bulk; want a fixed weekly schedule and an invoice.' },
      { name: 'Families ordering for events', description: 'Order less often but spend more per order.' },
    ],
    competitors: [
      { name: `Home-based ${p.label.split(' ')[0]} sellers (WhatsApp/Facebook)`, offering: `Similar ${unit}s, informal ordering`, priceText: `${pkr(low)}–${pkr(r10(base))}`, sourceId: null },
      { name: `Established shops in ${idea.city}`, offering: 'Wider menu or range, walk-in and delivery apps', priceText: `${pkr(r10(base))}–${pkr(high)}`, sourceId: 'S1' },
      { name: 'Delivery-app listings', offering: 'Fast delivery, higher prices after commission', priceText: `${pkr(r10(high * 1.1))}+`, sourceId: null },
    ],
    claims: [
      { id: 'm1', heading: 'Target customers', text: `${idea.customers} in ${place} are the most likely first buyers.`, confidence: 'Moderate', reason: 'Based on your description and similar sellers, small sample.', sourceId: null },
      { id: 'm2', heading: 'Competitors', text: `Similar sellers in ${idea.city} charge about ${pkr(low)}–${pkr(high)} per ${unit}.`, confidence: 'Moderate', reason: 'Price ranges from sample business studies.', sourceId: 'S1' },
      { id: 'm3', heading: 'Pricing', text: `Rising costs mean customers in this market notice price increases above ${pkr(high)}.`, confidence: 'Moderate', reason: 'National price data, not specific to your area.', sourceId: 'S2' },
      { id: 'm4', heading: 'Demand', text: `About ${p.perWeek} ${unit}s a week is possible in month one, growing as word spreads.`, confidence: 'Low', reason: 'No local sales data; estimated from similar sellers.', sourceId: null },
    ],
    sources: SOURCES(),
    priceRange: { low, high, unit },
    overall: { level: 'Moderate', reason: `Prices come from sample studies; demand is a model estimate.` },
  };
}

export async function mockBusiness(idea: Idea, market: MarketOutput, approvalNote: string | null, revisionNote: string | null, progress: Progress): Promise<BusinessOutput & { demo: true }> {
  const p = PROFILE[kindOf(idea)];
  const unit = market.priceRange?.unit || p.unit;
  const main = r10(idea.price || ((market.priceRange?.low ?? p.price) + (market.priceRange?.high ?? p.price)) / 2);
  await steps(progress, ['Reading the approved market research', 'Writing the value proposition and priced offerings', 'Planning how to reach the first customers']);
  const focus = approvalNote ? ` (focus requested: ${approvalNote})` : '';
  return {
    demo: true,
    summary: `Position the business as the dependable, fairly priced choice for ${idea.customers.toLowerCase()}. Lead with a ${pkr(main)} ${unit} and add a weekly plan that rewards regular customers${focus}.`,
    steps: ['Read the approved market research.', 'Wrote the value proposition.', 'Priced 3 offerings in PKR.', 'Planned the first 3 months of marketing.'],
    valueProposition: `For ${idea.customers.toLowerCase()} in ${idea.city} who want something reliable without paying delivery-app prices, we offer ${idea.idea.replace(/^an?\s+/i, '').replace(/\.$/, '')} — ordered in one WhatsApp message, on time, every time.`,
    offerings: [
      { name: `Standard ${unit}`, description: 'The everyday main offering.', pricePKR: main, unit: `per ${unit}` },
      { name: 'Weekly plan (5 orders)', description: 'Pay once a week, save about 8%.', pricePKR: r10(main * 5 * 0.92), unit: 'per week' },
      { name: 'Premium option', description: 'Larger size or extra items for special days.', pricePKR: r10(main * 1.35), unit: `per ${unit}` },
    ],
    goToMarket: [
      { step: 'Weeks 1–2: Free tasting', detail: `Give 30 free samples to ${idea.customers.toLowerCase()} and collect WhatsApp numbers.` },
      { step: 'Weeks 2–4: WhatsApp catalogue', detail: 'Share a menu card with prices and an order cut-off time each day.' },
      { step: 'Month 2: Referral offer', detail: 'Every customer who brings a friend gets one order free.' },
      { step: `Month 2–3: ${p.channel}`, detail: 'Post twice a week with real photos and customer reviews.' },
      { step: 'Month 3: Bulk partners', detail: 'Pitch weekly plans to 5 hostels or offices nearby.' },
    ],
    claims: [
      { id: 'b1', heading: 'Pricing', text: `${pkr(main)} per ${unit} sits inside the competitor range of ${pkr(market.priceRange?.low ?? main)}–${pkr(market.priceRange?.high ?? main)}.`, confidence: 'Moderate', reason: 'Range from the approved market research.', sourceId: 'S1' },
      { id: 'b2', heading: 'Positioning', text: 'Reliability and on-time delivery matter more to these customers than variety.', confidence: 'Moderate', reason: 'Model estimate based on the customer groups found.', sourceId: null },
      { id: 'b3', heading: 'Channels', text: `${p.channel} reach this group at almost no cost.`, confidence: 'Low', reason: 'Common for small sellers; not tested for your area.', sourceId: null },
    ],
    sources: market.sources,
    overall: { level: revisionNote ? 'Moderate' : 'Moderate', reason: 'Prices follow the research; channels are untested.' },
  };
}

export async function mockFinance(idea: Idea, _market: MarketOutput, business: BusinessOutput, _a: string | null, _r: string | null, progress: Progress): Promise<{ output: FinanceOutput & { demo: true }; assumptions: Assumptions }> {
  const k = kindOf(idea);
  const p = PROFILE[k];
  const main = business.offerings[0];
  await steps(progress, ['Reading the approved business plan', 'Estimating twelve-month costs in PKR', 'Working out break-even and funding needed']);
  const unitCost = r10((main.pricePKR * p.unitCost) / p.price);
  const delivery = r10((main.pricePKR * p.delivery) / p.price);
  const assumptions: Assumptions = {
    pricePerUnit: main.pricePKR,
    unitLabel: main.unit.replace(/^per\s+/i, ''),
    unitsPerWeek: p.perWeek,
    monthlyGrowthPct: 10,
    variableCostPerUnit: unitCost,
    deliveryCostPerUnit: delivery,
    fixedMonthly: [
      { label: k === 'education' ? 'Room rent' : k === 'food' || k === 'bakery' ? 'Kitchen rent' : k === 'tech' ? 'Co-working desk and hosting' : 'Workspace rent', amount: k === 'education' ? 25000 : 30000 },
      { label: 'Helper salary', amount: 35000 },
      { label: 'Marketing and printing', amount: 8000 },
      { label: 'Internet and phone', amount: 4000 },
    ],
    startupCosts: [
      { label: 'Equipment', amount: k === 'education' ? 60000 : 95000 },
      { label: 'Packaging and first stock', amount: 30000 },
      { label: 'Branding and menu cards', amount: 15000 },
    ],
    startingBudget: idea.budget ?? 0,
  };
  const recommended = r10(main.pricePKR * 1.18);
  return {
    assumptions,
    output: {
      demo: true,
      summary: `Each ${assumptions.unitLabel} costs about ${pkr(unitCost + delivery)} to make and deliver. With rent and a helper, the business needs steady weekly orders before it covers its monthly costs.`,
      steps: ['Read the approved business plan.', 'Estimated unit costs and monthly fixed costs.', 'Projected 12 months of sales in PKR.', 'Worked out break-even and funding needed.'],
      recommendedPrice: recommended,
      recommendedPriceReason: `At ${pkr(recommended)} the margin per ${assumptions.unitLabel} covers rent and salary about two months sooner.`,
      claims: [
        { id: 'f1', heading: 'Unit cost', text: `Ingredients or materials cost about ${pkr(unitCost)} per ${assumptions.unitLabel}.`, confidence: 'Moderate', reason: 'Sample cost studies; check with your own supplier.', sourceId: 'S1' },
        { id: 'f2', heading: 'Fixed costs', text: `Monthly fixed costs are about ${pkr(77000)}, mostly rent and one helper.`, confidence: 'Moderate', reason: 'Typical for a small setup in a big city.', sourceId: null },
        { id: 'f3', heading: 'Demand growth', text: '10% more orders each month is assumed for the first year.', confidence: 'Low', reason: 'Model estimate; depends on referrals working.', sourceId: null },
      ],
      overall: { level: 'Low', reason: 'Costs are sample estimates and demand growth is assumed.' },
    },
  };
}

export async function mockPm(idea: Idea, _m: MarketOutput, business: BusinessOutput, _f: FinanceOutput, proj: Projection, a: Assumptions): Promise<PmOutput & { demo: true }> {
  await sleep(config.mockStepMs);
  const be = proj.breakEvenMonth ? `starts covering its monthly costs in month ${proj.breakEvenMonth}` : 'does not cover its monthly costs within 12 months';
  return {
    demo: true,
    executiveSummary: `${business.valueProposition} At ${pkr(a.pricePerUnit)} per ${a.unitLabel} and about ${a.unitsPerWeek} orders a week to start, the business ${be} and needs about ${pkr(proj.peakFundingNeed)} in total before it does. Twelve-month revenue is about ${pkr(proj.totalRevenue)}. Check the demand estimate first: it has the lowest confidence and changes every other number.`,
    steps: ['Checked that every stage was approved.', 'Compared the agents’ numbers for disagreements.', 'Assembled the report.'],
    checkedAt: new Date().toISOString(),
  };
}
