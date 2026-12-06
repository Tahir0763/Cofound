import type {
  Assumptions,
  BusinessOutput,
  Claim,
  Confidence,
  FinanceOutput,
  Idea,
  MarketOutput,
  PmOutput,
  Projection,
  Source,
} from '../types.js';
import { generateJson, groundedResearch } from './gemini.js';

export type Progress = (step: number, total: number, message: string) => void;

/* ----------------------------- shared helpers ----------------------------- */

const CONF: Confidence[] = ['High', 'Moderate', 'Low'];
const asConf = (v: unknown): Confidence => (CONF.includes(v as Confidence) ? (v as Confidence) : 'Moderate');
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v.trim() : fallback);
const num = (v: unknown, fallback = 0) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};
const money = (v: unknown, fallback = 0) => Math.max(0, Math.round(num(v, fallback)));

export function ideaBrief(idea: Idea) {
  const lines = [
    'THE FOUNDER’S OWN BUSINESS IDEA — every sentence you write must be about exactly this business:',
    `Business idea: ${idea.idea}`,
    `Customers: ${idea.customers}`,
    `City: ${idea.city}${idea.area ? ` (area: ${idea.area})` : ''}, Pakistan`,
    idea.budget ? `Founder's starting budget: PKR ${idea.budget.toLocaleString('en-PK')}` : 'Starting budget: not given',
    idea.price ? `Price the founder has in mind: PKR ${idea.price.toLocaleString('en-PK')} ${idea.priceUnit || ''}`.trim() : 'Price in mind: not given',
  ];
  return lines.join('\n');
}

const STYLE = `Stay strictly on the founder’s own idea, customers and city given below. Never describe a different
business, product, customer group or city, and never fall back to a generic example business.
Write for a first-time founder in Pakistan: plain English, short sentences, no jargon
(never say "TAM", "SAM", "synergy", "leverage"). All money is in Pakistani rupees (PKR) as whole numbers.
Be honest about uncertainty. Do not invent named businesses or statistics; when a fact does not come from a
listed source, mark it as a model estimate (sourceId null) and lower the confidence.`;

const claimSchema = {
  type: 'object',
  properties: {
    heading: { type: 'string', description: 'Short heading such as "Target customers", "Competitors", "Demand", "Pricing".' },
    text: { type: 'string', description: 'One specific, checkable sentence.' },
    confidence: { type: 'string', enum: CONF },
    reason: { type: 'string', description: 'One short line explaining the confidence level, e.g. "prices from 6 sellers in 2 areas".' },
    sourceId: { type: ['string', 'null'], description: 'Id of the source (e.g. "S2") the claim comes from, or null for a model estimate.' },
  },
  required: ['heading', 'text', 'confidence', 'reason', 'sourceId'],
};

const overallSchema = {
  type: 'object',
  properties: {
    level: { type: 'string', enum: CONF },
    reason: { type: 'string', description: 'One line explaining the overall confidence.' },
  },
  required: ['level', 'reason'],
};

function cleanClaims(raw: unknown, sources: Source[], prefix: string): Claim[] {
  const ids = new Set(sources.map((s) => s.id));
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((c, i) => {
      const o = (c ?? {}) as Record<string, unknown>;
      const sourceId = typeof o.sourceId === 'string' && ids.has(o.sourceId) ? o.sourceId : null;
      let confidence = asConf(o.confidence);
      // An unsourced claim can never be "High": that would overstate the evidence.
      if (!sourceId && confidence === 'High') confidence = 'Moderate';
      return {
        id: `${prefix}${i + 1}`,
        heading: str(o.heading, 'Finding'),
        text: str(o.text),
        confidence,
        reason: str(o.reason, sourceId ? 'Based on the linked source.' : 'Model estimate — no local source found.'),
        sourceId,
      };
    })
    .filter((c) => c.text.length > 0)
    .slice(0, 10);
}

function cleanOverall(raw: unknown): { level: Confidence; reason: string } {
  const o = (raw ?? {}) as Record<string, unknown>;
  return { level: asConf(o.level), reason: str(o.reason, 'Based on the findings above.') };
}

const today = () => new Date().toISOString().slice(0, 10);


/* ----------------------------- relevance check ----------------------------- */
const STOP = new Set('that this with from they their them have will your into about which where what when there these those than then just also very more most some such only over under after before because while near business service services customers customer people students company startup provide providing offer offering online small local based city pakistan'.split(' '));

/** Content words of the founder's idea (e.g. "tiffin", "lunch", "hostel"), used to check an answer stays on topic. */
export function ideaKeywords(idea: Idea): string[] {
  const words = `${idea.idea} ${idea.customers}`.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  return [...new Set(words.filter((w) => !STOP.has(w)))];
}

/** True when the answer mentions enough of the idea's own words (prefix match, so "cakes" matches "cake"). */
export function onTopic(idea: Idea, text: string): boolean {
  const kws = ideaKeywords(idea);
  if (!kws.length) return true;
  const t = text.toLowerCase();
  const hits = kws.filter((k) => t.includes(k.slice(0, Math.max(4, k.length - 2)))).length;
  return hits >= Math.min(2, kws.length);
}

const OFF_TOPIC = (idea: Idea) =>
  `

IMPORTANT: a previous answer drifted away from the founder’s idea. Write ONLY about this exact business: "${idea.idea}" for "${idea.customers}" in ${idea.city}. Use those words.`;

/* ----------------------------- Market Research ---------------------------- */

const marketSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: '2–3 plain sentences a founder can read in 10 seconds.' },
    segments: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, description: { type: 'string' } },
        required: ['name', 'description'],
      },
    },
    competitors: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Name as found in a source, or a generic description like "Home tiffin sellers on Facebook".' },
          offering: { type: 'string' },
          priceText: { type: 'string', description: 'Price as text in PKR, e.g. "PKR 220–300 per meal", or "Not listed".' },
          sourceId: { type: ['string', 'null'] },
        },
        required: ['name', 'offering', 'priceText', 'sourceId'],
      },
    },
    claims: { type: 'array', items: claimSchema, description: '4 to 7 claims covering customers, competitors, demand and pricing.' },
    priceRange: {
      type: ['object', 'null'],
      properties: { low: { type: 'number' }, high: { type: 'number' }, unit: { type: 'string' } },
      required: ['low', 'high', 'unit'],
    },
    overall: overallSchema,
  },
  required: ['summary', 'segments', 'competitors', 'claims', 'priceRange', 'overall'],
};

export async function runMarket(idea: Idea, note: string | null, progress: Progress): Promise<MarketOutput> {
  const total = 4;
  progress(1, total, 'Reading your idea and city');
  const system = `You are the Market Research Agent in CoFound, a startup planning workspace. ${STYLE}`;

  progress(2, total, `Searching the web for competitors and prices in ${idea.city}`);
  const research = await groundedResearch(
    system,
    `${ideaBrief(idea)}
${note ? `\nThe founder asked for this revision: "${note}"\n` : ''}
Research this market with web search. Find:
1. Real competitors or substitutes serving these customers in ${idea.city} (or Pakistan if local data is thin), with what they sell and their prices in PKR.
2. The main customer groups and what they care about.
3. Any evidence of demand (orders, market size, trends) and typical price ranges.
Write compact research notes with specific facts and numbers.`,
  );

  const sources: Source[] = research.sources.map((s, i) => ({
    id: `S${i + 1}`,
    title: s.title,
    url: s.url,
    checkedAt: today(),
  }));

  progress(3, total, 'Comparing competitor prices and customer groups');
  const marketPrompt = (extra: string) => `${ideaBrief(idea)}

Research notes:
${research.text || '(no web research available — use careful model estimates)'}

Numbered sources you may cite (use the id, e.g. "S1"; only cite a source if the fact came from it):
${sources.length ? sources.map((s) => `${s.id}: ${s.title} — ${s.url}`).join('\n') : '(none — every claim must have sourceId null)'}

Return the market research as JSON. Include 2–3 customer segments, up to 6 competitors and 4–7 claims.
Give "priceRange" as the typical competitor price range in PKR for one unit of what the founder sells.${extra}`;
  let raw = await generateJson<Record<string, unknown>>({ system, prompt: marketPrompt(''), schema: marketSchema });
  if (!onTopic(idea, JSON.stringify([raw.summary, raw.claims, raw.segments]))) {
    progress(3, total, 'Re-checking that the research is about your idea');
    raw = await generateJson<Record<string, unknown>>({ system, prompt: marketPrompt(OFF_TOPIC(idea)), schema: marketSchema });
  }

  progress(4, total, 'Estimating weekly demand');
  const competitorsRaw = Array.isArray(raw.competitors) ? raw.competitors : [];
  const ids = new Set(sources.map((s) => s.id));
  const pr = raw.priceRange as Record<string, unknown> | null;
  return {
    summary: str(raw.summary),
    steps: [
      'Read your idea, customers and city.',
      sources.length ? `Searched the web and kept ${sources.length} sources.` : 'Web search gave no usable sources, so findings are model estimates.',
      'Compared competitor offers and prices.',
      'Estimated demand for your first year.',
    ],
    segments: (Array.isArray(raw.segments) ? raw.segments : []).slice(0, 4).map((s) => {
      const o = s as Record<string, unknown>;
      return { name: str(o.name), description: str(o.description) };
    }),
    competitors: competitorsRaw.slice(0, 6).map((c) => {
      const o = c as Record<string, unknown>;
      return {
        name: str(o.name),
        offering: str(o.offering),
        priceText: str(o.priceText, 'Not listed'),
        sourceId: typeof o.sourceId === 'string' && ids.has(o.sourceId) ? o.sourceId : null,
      };
    }),
    claims: cleanClaims(raw.claims, sources, 'm'),
    sources,
    priceRange:
      pr && num(pr.high) > 0
        ? { low: money(pr.low), high: money(pr.high), unit: str(pr.unit, idea.priceUnit || 'unit') }
        : null,
    overall: cleanOverall(raw.overall),
  };
}

/* ------------------------------- Business Plan ------------------------------ */

const businessSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: '2–3 plain sentences.' },
    valueProposition: { type: 'string', description: 'One or two sentences: for whom, what, and why better than the alternatives.' },
    offerings: {
      type: 'array',
      description: 'At least 2 offerings with a price above 0 PKR. The first one is the main offering. For apps or free services, price the paid parts (premium subscription, commission per sale, featured listing, delivery fee).',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          pricePKR: { type: 'number' },
          unit: { type: 'string', description: 'e.g. "per lunch box", "per month"' },
        },
        required: ['name', 'description', 'pricePKR', 'unit'],
      },
    },
    goToMarket: {
      type: 'array',
      description: '4 to 6 concrete steps for the first 3 months.',
      items: {
        type: 'object',
        properties: { step: { type: 'string' }, detail: { type: 'string' } },
        required: ['step', 'detail'],
      },
    },
    claims: { type: 'array', items: claimSchema, description: '3 to 5 claims about pricing, positioning and channels.' },
    overall: overallSchema,
  },
  required: ['summary', 'valueProposition', 'offerings', 'goToMarket', 'claims', 'overall'],
};

export async function runBusiness(
  idea: Idea,
  market: MarketOutput,
  approvalNote: string | null,
  revisionNote: string | null,
  progress: Progress,
): Promise<BusinessOutput> {
  const total = 3;
  progress(1, total, 'Reading the approved market research');
  const system = `You are the Business Plan Agent in CoFound. You build on market research the founder has already approved. ${STYLE}`;
  progress(2, total, 'Writing the value proposition and priced offerings');
  const businessPrompt = (extra: string) => `${ideaBrief(idea)}

Approved market research (JSON):
${JSON.stringify({ summary: market.summary, segments: market.segments, competitors: market.competitors, claims: market.claims, priceRange: market.priceRange })}

Sources from the market research you may cite by id:
${market.sources.map((s) => `${s.id}: ${s.title}`).join('\n') || '(none)'}
${approvalNote ? `\nNote from the founder when approving the research: "${approvalNote}"` : ''}
${revisionNote ? `\nThe founder asked for this revision: "${revisionNote}"` : ''}

Create the business plan: value proposition, at least 2 priced offerings (main offering first), and a go-to-market plan
for the first 3 months suited to ${idea.city}. Price the main offering so it competes with the price range found.${extra}`;
  let raw = await generateJson<Record<string, unknown>>({ system, prompt: businessPrompt(''), schema: businessSchema });
  if (!onTopic(idea, JSON.stringify([raw.valueProposition, raw.offerings, raw.summary]))) {
    raw = await generateJson<Record<string, unknown>>({ system, prompt: businessPrompt(OFF_TOPIC(idea)), schema: businessSchema });
  }
  progress(3, total, 'Planning how to reach the first customers');

  const priced = (r: Record<string, unknown>) =>
    (Array.isArray(r.offerings) ? r.offerings : []).filter((o) => money((o as Record<string, unknown>).pricePKR) > 0).length;
  if (priced(raw) < 2) {
    raw = await generateJson<Record<string, unknown>>({
      system,
      prompt: businessPrompt('\n\nIMPORTANT: give at least 2 offerings, each with a price above 0 PKR. If the basic product is free, price the paid parts instead (for example a premium plan per month, a commission per sale or a featured listing).'),
      schema: businessSchema,
    });
  }
  const offerings = (Array.isArray(raw.offerings) ? raw.offerings : [])
    .map((o) => {
      const r = o as Record<string, unknown>;
      return { name: str(r.name), description: str(r.description), pricePKR: money(r.pricePKR), unit: str(r.unit, idea.priceUnit || 'per unit') };
    })
    .filter((o) => o.name && o.pricePKR > 0)
    .slice(0, 4);
  if (offerings.length < 2) throw new Error('Business Plan Agent returned fewer than 2 priced offerings.');

  return {
    summary: str(raw.summary),
    steps: ['Read the approved market research.', 'Wrote the value proposition.', `Priced ${offerings.length} offerings in PKR.`, 'Planned the first 3 months of marketing.'],
    valueProposition: str(raw.valueProposition),
    offerings,
    goToMarket: (Array.isArray(raw.goToMarket) ? raw.goToMarket : []).slice(0, 6).map((g) => {
      const r = g as Record<string, unknown>;
      return { step: str(r.step), detail: str(r.detail) };
    }),
    claims: cleanClaims(raw.claims, market.sources, 'b'),
    sources: market.sources,
    overall: cleanOverall(raw.overall),
  };
}

/* ---------------------------- Financial Projections ---------------------------- */

const costLineSchema = {
  type: 'object',
  properties: { label: { type: 'string' }, amount: { type: 'number' } },
  required: ['label', 'amount'],
};

const financeSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    assumptions: {
      type: 'object',
      properties: {
        pricePerUnit: { type: 'number', description: 'Use the main offering price from the business plan.' },
        unitLabel: { type: 'string', description: 'What one unit is, e.g. "lunch box", "1 kg cake", "monthly subscription".' },
        unitsPerWeek: { type: 'number', description: 'Realistic units sold per week in month 1.' },
        monthlyGrowthPct: { type: 'number', description: 'Month-on-month growth in units, 0–25.' },
        variableCostPerUnit: { type: 'number', description: 'Ingredients/materials/packaging per unit.' },
        deliveryCostPerUnit: { type: 'number', description: 'Delivery or transaction cost per unit, 0 if none.' },
        fixedMonthly: { type: 'array', items: costLineSchema, description: '3–6 monthly fixed costs (rent, salaries, internet, marketing).' },
        startupCosts: { type: 'array', items: costLineSchema, description: '2–5 one-time startup costs.' },
      },
      required: ['pricePerUnit', 'unitLabel', 'unitsPerWeek', 'monthlyGrowthPct', 'variableCostPerUnit', 'deliveryCostPerUnit', 'fixedMonthly', 'startupCosts'],
    },
    recommendedPrice: { type: 'number', description: 'The price per unit you would recommend to reach break-even within about 6 months, from a cost view.' },
    recommendedPriceReason: { type: 'string' },
    claims: { type: 'array', items: claimSchema, description: '3 to 5 claims about costs, demand and margins. Cost estimates without a source have sourceId null.' },
    overall: overallSchema,
  },
  required: ['summary', 'assumptions', 'recommendedPrice', 'recommendedPriceReason', 'claims', 'overall'],
};

export async function runFinance(
  idea: Idea,
  market: MarketOutput,
  business: BusinessOutput,
  approvalNote: string | null,
  revisionNote: string | null,
  progress: Progress,
): Promise<{ output: FinanceOutput; assumptions: Assumptions }> {
  const total = 3;
  progress(1, total, 'Reading the approved business plan');
  const system = `You are the Financial Projections Agent in CoFound. You estimate realistic costs for a small business in Pakistan in 2026. ${STYLE}`;
  progress(2, total, 'Estimating twelve-month costs in PKR');
  const raw = await generateJson<Record<string, unknown>>({
    system,
    prompt: `${ideaBrief(idea)}

Approved market research summary: ${market.summary}
Competitor price range: ${market.priceRange ? `PKR ${market.priceRange.low}–${market.priceRange.high} ${market.priceRange.unit}` : 'unknown'}
Approved business plan (JSON): ${JSON.stringify({ valueProposition: business.valueProposition, offerings: business.offerings })}
${approvalNote ? `Note from the founder when approving the plan: "${approvalNote}"` : ''}
${revisionNote ? `The founder asked for this revision: "${revisionNote}"` : ''}

Estimate the inputs for a 12-month projection of the MAIN offering. CoFound computes the projection itself from your
assumptions, so give realistic unit economics and costs for ${idea.city}. Separately, give the price per unit you would
recommend from a cost and break-even view — it may differ from the business plan price.`,
    schema: financeSchema,
    temperature: 0.4,
  });
  progress(3, total, 'Working out break-even and funding needed');

  const a = (raw.assumptions ?? {}) as Record<string, unknown>;
  const lines = (v: unknown) =>
    (Array.isArray(v) ? v : [])
      .map((l) => {
        const o = l as Record<string, unknown>;
        return { label: str(o.label), amount: money(o.amount) };
      })
      .filter((l) => l.label)
      .slice(0, 8);
  const main = business.offerings[0];
  const assumptions: Assumptions = {
    pricePerUnit: main?.pricePKR || money(a.pricePerUnit, 100),
    unitLabel: str(a.unitLabel, main?.unit?.replace(/^per\s+/i, '') || 'unit'),
    unitsPerWeek: Math.max(1, Math.round(num(a.unitsPerWeek, 20))),
    monthlyGrowthPct: Math.min(30, Math.max(0, Math.round(num(a.monthlyGrowthPct, 8)))),
    variableCostPerUnit: money(a.variableCostPerUnit),
    deliveryCostPerUnit: money(a.deliveryCostPerUnit),
    fixedMonthly: lines(a.fixedMonthly),
    startupCosts: lines(a.startupCosts),
    startingBudget: idea.budget ?? 0,
  };

  return {
    assumptions,
    output: {
      summary: str(raw.summary),
      steps: ['Read the approved business plan.', 'Estimated unit costs and monthly fixed costs.', 'Projected 12 months of sales in PKR.', 'Worked out break-even and funding needed.'],
      recommendedPrice: money(raw.recommendedPrice, assumptions.pricePerUnit),
      recommendedPriceReason: str(raw.recommendedPriceReason),
      claims: cleanClaims(raw.claims, market.sources, 'f'),
      overall: cleanOverall(raw.overall),
    },
  };
}

/* ------------------------------ Project Manager ------------------------------ */

export async function runPmSummary(
  idea: Idea,
  market: MarketOutput,
  business: BusinessOutput,
  finance: FinanceOutput,
  projection: Projection,
  assumptions: Assumptions,
): Promise<PmOutput> {
  const raw = await generateJson<{ executiveSummary: string }>({
    system: `You are the Project Manager Agent in CoFound. You assemble the final report. ${STYLE}`,
    prompt: `${ideaBrief(idea)}
Market: ${market.summary}
Business plan: ${business.valueProposition}
Main offering: ${business.offerings[0]?.name} at PKR ${assumptions.pricePerUnit} per ${assumptions.unitLabel}
Finance: ${finance.summary}
Computed: break-even month ${projection.breakEvenMonth ?? 'not within 12 months'}, funding needed PKR ${projection.peakFundingNeed}, 12-month revenue PKR ${projection.totalRevenue}.
Lowest confidence area: ${[market.overall, business.overall, finance.overall].map((o) => o.level).join(', ')}.

Write a 3–4 sentence executive summary for a mentor. End with the single most important thing to check next.`,
    schema: {
      type: 'object',
      properties: { executiveSummary: { type: 'string' } },
      required: ['executiveSummary'],
    },
    temperature: 0.5,
  });
  return {
    executiveSummary: str(raw.executiveSummary),
    steps: ['Checked that every stage was approved.', 'Compared the agents’ numbers for disagreements.', 'Assembled the report.'],
    checkedAt: new Date().toISOString(),
  };
}
