import { Briefcase, Calculator, ClipboardCheck, Search } from 'lucide-react';
import type { AgentId, StageStatus } from './types';

export const AGENTS: { id: AgentId; name: string; short: string; role: string; does: string; color: string; Icon: typeof Search }[] = [
  {
    id: 'market',
    name: 'Market Research Agent',
    short: 'Market research',
    role: 'Finds your competitors, customers and prices.',
    does: 'Searches the web for competitors and prices in your city, and links every claim to a source.',
    color: '#0B7A76',
    Icon: Search,
  },
  {
    id: 'business',
    name: 'Business Plan Agent',
    short: 'Business plan',
    role: 'Writes your value proposition and priced offerings.',
    does: 'Turns the approved research into what you sell, at what price, and how you reach your first customers.',
    color: '#5145E5',
    Icon: Briefcase,
  },
  {
    id: 'finance',
    name: 'Financial Projections Agent',
    short: 'Financial projections',
    role: 'Estimates 12-month costs, break-even and funding in PKR.',
    does: 'Estimates costs and sales for twelve months in rupees, and shows when you break even.',
    color: '#C2560C',
    Icon: Calculator,
  },
  {
    id: 'pm',
    name: 'Project Manager Agent',
    short: 'Project manager',
    role: 'Keeps the order, flags disagreements and builds your report.',
    does: 'Makes sure nothing starts before you approve it, spots when agents disagree, and assembles the report.',
    color: '#C0306B',
    Icon: ClipboardCheck,
  },
];

export const agentById = (id: AgentId) => AGENTS.find((a) => a.id === id)!;

/** Status words used everywhere (desk, chip, screen reader). Never colour alone. */
export const STATUS_TEXT: Record<StageStatus, string> = {
  not_started: 'Not started',
  working: 'Working',
  awaiting_approval: 'Waiting for you',
  complete: 'Complete',
  error: 'Stopped',
};

export const WAITS_FOR: Record<AgentId, string> = {
  market: 'Starts when you allow AI on the consent screen.',
  business: 'Starts after you approve the market research.',
  finance: 'Starts after you approve the business plan.',
  pm: 'Watches the other agents and assembles your report.',
};
