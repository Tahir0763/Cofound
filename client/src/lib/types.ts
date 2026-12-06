export type AgentId = 'market' | 'business' | 'finance' | 'pm';
export type StageStatus = 'not_started' | 'working' | 'awaiting_approval' | 'complete' | 'error';
export type PlanStatus = 'draft' | 'working' | 'awaiting_approval' | 'needs_decision' | 'complete' | 'error';
export type Confidence = 'High' | 'Moderate' | 'Low';

export interface Idea {
  idea: string;
  customers: string;
  city: string;
  area?: string;
  budget?: number | null;
  price?: number | null;
  priceUnit?: string;
}

export interface Source { id: string; title: string; url: string; checkedAt: string }
export interface Claim { id: string; heading: string; text: string; confidence: Confidence; reason: string; sourceId: string | null; flagged?: boolean }
export interface Overall { level: Confidence; reason: string }

export interface MarketOutput {
  demo?: boolean;
  summary: string;
  steps: string[];
  segments: { name: string; description: string }[];
  competitors: { name: string; offering: string; priceText: string; sourceId: string | null }[];
  claims: Claim[];
  sources: Source[];
  priceRange: { low: number; high: number; unit: string } | null;
  overall: Overall;
}
export interface Offering { name: string; description: string; pricePKR: number; unit: string }
export interface BusinessOutput {
  demo?: boolean;
  summary: string;
  steps: string[];
  valueProposition: string;
  offerings: Offering[];
  goToMarket: { step: string; detail: string }[];
  claims: Claim[];
  sources: Source[];
  overall: Overall;
}
export interface FinanceOutput {
  demo?: boolean;
  summary: string;
  steps: string[];
  recommendedPrice: number;
  recommendedPriceReason: string;
  claims: Claim[];
  overall: Overall;
}
export interface PmOutput { demo?: boolean; executiveSummary: string; steps: string[]; checkedAt: string }

export interface CostLine { label: string; amount: number }
export interface Assumptions {
  pricePerUnit: number;
  unitLabel: string;
  unitsPerWeek: number;
  monthlyGrowthPct: number;
  variableCostPerUnit: number;
  deliveryCostPerUnit: number;
  fixedMonthly: CostLine[];
  startupCosts: CostLine[];
  startingBudget: number;
}
export interface MonthRow { month: number; units: number; revenue: number; variableCosts: number; fixedCosts: number; profit: number; cumulativeCash: number }
export interface Projection {
  months: MonthRow[];
  breakEvenMonth: number | null;
  paybackMonth: number | null;
  peakFundingNeed: number;
  fundingGap: number;
  totalRevenue: number;
  totalProfit: number;
  marginPerUnit: number;
}

export interface Disagreement {
  id: string;
  topic: string;
  field: 'pricePerUnit';
  positions: { agent: 'market' | 'business' | 'finance'; value: number; reason: string; sourceId: string | null }[];
  status: 'open' | 'resolved';
  resolvedValue?: number;
  resolvedBy?: 'business' | 'finance' | 'founder';
  resolvedAt?: string;
}

export interface Stage<T = unknown> {
  status: StageStatus;
  activity: string | null;
  progress: { step: number; total: number };
  error: string | null;
  output: T | null;
  approvedAt: string | null;
  approvalNote: string | null;
  revisionNote: string | null;
  runCount: number;
  updatedAt: string | null;
}

export interface PlanSummary {
  id: string;
  title: string;
  status: PlanStatus;
  stageLabel: string;
  pendingApproval: 'market' | 'business' | null;
  city: string;
  createdAt: string;
  updatedAt: string;
}

export interface Plan extends PlanSummary {
  idea: Idea;
  consentAt: string | null;
  stages: { market: Stage<MarketOutput>; business: Stage<BusinessOutput>; finance: Stage<FinanceOutput>; pm: Stage<PmOutput> };
  activity: { agent: AgentId; message: string; at: string }[];
  assumptions: Assumptions | null;
  assumptionsOriginal: Assumptions | null;
  projection: Projection | null;
  disagreements: Disagreement[];
  reportEdits: Record<string, string>;
}

export interface User { id: string; name: string | null; email: string | null; isGuest: boolean }
export interface Settings { consentEveryPlan: boolean; reducedMotion: boolean; notifications: boolean; onboardingDone: boolean }
export interface Health { ok: boolean; db: boolean; ai: { mode: 'gemini' | 'mock'; provider: string; model: string }; cities: string[] }
