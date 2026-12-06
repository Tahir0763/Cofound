import type { Assumptions, BusinessOutput, Claim, FinanceOutput, MarketOutput, PmOutput, Projection, Source } from '../types.js';

/** The plan as the exporters need it (a complete plan). */
export interface ExportPlan {
  title: string;
  idea: { idea: string; customers: string; city: string; area?: string };
  updatedAt: string;
  stages: {
    market: { output: MarketOutput; approvedAt: string | null };
    business: { output: BusinessOutput; approvedAt: string | null };
    finance: { output: FinanceOutput };
    pm: { output: PmOutput | null };
  };
  assumptions: Assumptions | null;
  projection: Projection | null;
  reportEdits: Record<string, string>;
}

export const pkr = (n: number) => `${n < 0 ? '-' : ''}PKR ${Math.abs(Math.round(n)).toLocaleString('en-PK')}`;

export const claimLabel = (c: Claim, sources: Source[]) => {
  const src = c.sourceId ? sources.find((s) => s.id === c.sourceId) : null;
  return `${c.confidence} confidence — ${c.reason}${src ? ` [${src.id}]` : ' [Model estimate]'}`;
};

export function reportText(plan: ExportPlan) {
  const m = plan.stages.market.output;
  const b = plan.stages.business.output;
  const f = plan.stages.finance.output;
  const pm = plan.stages.pm.output;
  const e = plan.reportEdits ?? {};
  return {
    summary: e.summary ?? pm?.executiveSummary ?? b.summary,
    market: e.market ?? m.summary,
    business: e.business ?? b.summary,
    finance: e.finance ?? f.summary,
  };
}

export const DISCLAIMER =
  'This plan was drafted with CoFound, an AI-assisted planning tool. It is decision support, not financial advice. ' +
  'Claims marked “Model estimate” have no source and should be checked before you rely on them.';
