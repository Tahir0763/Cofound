// Shared domain types for the CoFound API.

export type AgentId = 'market' | 'business' | 'finance' | 'pm';
export type WorkingAgentId = Exclude<AgentId, 'pm'>;

/** not_started → working → (awaiting_approval) → complete; error at any point. */
export type StageStatus = 'not_started' | 'working' | 'awaiting_approval' | 'complete' | 'error';

/** The single status shown on Home for a plan. */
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

export interface Source {
  id: string;
  title: string;
  url: string;
  checkedAt: string;
}

export interface Claim {
  id: string;
  heading: string;
  text: string;
  confidence: Confidence;
  reason: string;
  sourceId: string | null; // null => "Model estimate"
  flagged?: boolean;
}

export interface MarketOutput {
  summary: string;
  steps: string[];
  segments: { name: string; description: string }[];
  competitors: { name: string; offering: string; priceText: string; sourceId: string | null }[];
  claims: Claim[];
  sources: Source[];
  priceRange: { low: number; high: number; unit: string } | null;
  overall: { level: Confidence; reason: string };
}

export interface Offering {
  name: string;
  description: string;
  pricePKR: number;
  unit: string;
}

export interface BusinessOutput {
  summary: string;
  steps: string[];
  valueProposition: string;
  offerings: Offering[];
  goToMarket: { step: string; detail: string }[];
  claims: Claim[];
  sources: Source[];
  overall: { level: Confidence; reason: string };
}

export interface CostLine {
  label: string;
  amount: number;
}

/** The numbers behind the 12-month projection. Editable in the Assumption Editor. */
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

export interface MonthRow {
  month: number;
  units: number;
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  profit: number;
  cumulativeCash: number; // after startup costs, before budget
}

export interface Projection {
  months: MonthRow[];
  breakEvenMonth: number | null; // first month with profit >= 0
  paybackMonth: number | null; // first month cumulative cash >= 0
  peakFundingNeed: number; // largest cash hole incl. startup costs
  fundingGap: number; // peakFundingNeed minus starting budget (>= 0)
  totalRevenue: number;
  totalProfit: number;
  marginPerUnit: number;
}

export interface FinanceOutput {
  summary: string;
  steps: string[];
  recommendedPrice: number;
  recommendedPriceReason: string;
  claims: Claim[];
  overall: { level: Confidence; reason: string };
}

export interface PmOutput {
  executiveSummary: string;
  steps: string[];
  checkedAt: string;
}

export interface Disagreement {
  id: string;
  topic: string;
  field: 'pricePerUnit';
  positions: {
    agent: WorkingAgentId;
    value: number;
    reason: string;
    sourceId: string | null;
  }[];
  status: 'open' | 'resolved';
  resolvedValue?: number;
  resolvedBy?: 'business' | 'finance' | 'founder';
  resolvedAt?: string;
}
