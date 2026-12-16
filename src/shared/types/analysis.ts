/**
 * AI analysis shapes and final report models.
 */
import type { IdeaBrief } from '~/shared/types/brief';
import type { CogsDraft, CogsInput, CogsResult } from '~/shared/types/cogs';
import type { LocationResult } from '~/shared/types/location';
import type { ResearchBundle, ResearchSourceInfo } from '~/shared/types/research';
import type { Confidence, PriceSensitivity, RiskSeverity } from '~/shared/types/common';

export interface TrendDriver {
  title: string;
  detail: string;
  sourceIds: string[];
}

export interface RiskItem {
  title: string;
  severity: RiskSeverity;
  detail: string;
  mitigation: string;
}

export interface Persona {
  name: string;
  segment: string;
  ageRange: string;
  description: string;
  needs: string[];
  buyingTriggers: string[];
  priceSensitivity: PriceSensitivity;
  whereToFind: string[];
  estimatedSharePct?: number;
}

export interface MenuIdea {
  name: string;
  description: string;
  price?: number;
  role?: string;
}

export interface SalesChannelFit {
  channel: string;
  fit: 'high' | 'medium' | 'low' | string;
  notes: string;
}

export interface ValidationExperiment {
  title: string;
  hypothesis: string;
  method: string;
  cost: number | string;
  durationDays: number;
  successCriteria: string;
}

export interface PlanWeek {
  week: number;
  focus: string;
  tasks: string[];
  deliverable: string;
}

export interface Kpi {
  name: string;
  target: string;
  why: string;
}

export interface SourceInsight {
  sourceId: string;
  insight: string;
}

/** Lenient AI output shape: every field is optional and sanitized before merge. */
export interface AiAnalysis {
  executiveSummary?: string;
  trend?: {
    score?: number;
    verdict?: string;
    stage?: string;
    drivers?: TrendDriver[];
    risks?: RiskItem[];
    opportunities?: string[];
  };
  buyers?: {
    personas?: Persona[];
    primaryPersona?: string;
    sizingNote?: string;
  };
  positioning?: {
    valueProposition?: string;
    differentiators?: string[];
    menuIdeas?: MenuIdea[];
    brandingIdeas?: string[];
    salesChannels?: SalesChannelFit[];
  };
  pricing?: {
    strategy?: string;
    recommendedPrice?: number;
    priceMin?: number;
    priceMax?: number;
    rationale?: string;
    psychologicalPrice?: number;
    bundleIdeas?: string[];
    competitorBandNote?: string;
  };
  cogsDraft?: Partial<CogsDraft> | null;
  location?: {
    topDistricts?: {
      name: string;
      reason: string;
      suggestedMicroLocations?: string[];
      watchouts?: string[];
    }[];
    strategyNote?: string;
    channelFit?: string;
  };
  financialNotes?: {
    assumptions?: string[];
    kpis?: Kpi[];
    risks?: string[];
  };
  validation?: {
    experiments?: ValidationExperiment[];
    thirtyDayPlan?: PlanWeek[];
  };
  sourceInsights?: SourceInsight[];
  confidence?: Confidence;
  dataGaps?: string[];
}

export type AiStatus = 'ai' | 'local' | 'local-fallback';

export interface AiMeta {
  status: AiStatus;
  providerId?: string;
  providerName?: string;
  model?: string;
  latencyMs?: number;
  error?: string;
  note?: string;
}

/* -------------------------------------------------------------------------- */
/* Final report                                                               */
/* -------------------------------------------------------------------------- */

export interface AnalysisReport {
  id: string;
  createdAt: string;
  brief: IdeaBrief;
  engine: 'ai' | 'local' | 'hybrid';
  ai: AiMeta;
  executiveSummary: string;
  scores: {
    overall: number;
    trend: number;
    margin: number;
    location: number;
    label: string;
  };
  trend: {
    score: number;
    verdict: string;
    stage: string;
    drivers: TrendDriver[];
    risks: RiskItem[];
    opportunities: string[];
    momentum: ResearchBundle['momentum'];
  };
  buyers: {
    personas: Persona[];
    primaryPersona: string;
    sizingNote: string;
    marketContext: {
      cityPopulation: number;
      topDistrict: string;
      topDistrictPopulation: number;
      addressableNote: string;
    };
  };
  positioning: {
    valueProposition: string;
    differentiators: string[];
    menuIdeas: MenuIdea[];
    brandingIdeas: string[];
    salesChannels: SalesChannelFit[];
  };
  pricing: {
    strategy: string;
    recommendedPrice: number;
    priceMin: number;
    priceMax: number;
    rationale: string;
    psychologicalPrice?: number;
    bundleIdeas: string[];
    competitorBandNote: string;
    targetMarginPct: number;
  };
  cogs: {
    input: CogsInput;
    draftNotes: string;
    draftAssumptions: string[];
    result: CogsResult;
  };
  location: LocationResult;
  financialNotes: {
    assumptions: string[];
    kpis: Kpi[];
    risks: string[];
  };
  validation: {
    experiments: ValidationExperiment[];
    thirtyDayPlan: PlanWeek[];
  };
  sourceInsights: SourceInsight[];
  confidence: Confidence;
  dataGaps: string[];
  research: ResearchBundle;
  sourcesUsed: ResearchSourceInfo[];
  warnings: string[];
  meta: {
    durationMs: number;
    researchMs: number;
    aiMs: number;
    version: string;
  };
}

/* -------------------------------------------------------------------------- */
/* Persistence DTOs                                                           */
/* -------------------------------------------------------------------------- */

export interface ReportSummary {
  id: string;
  createdAt: string;
  idea: string;
  categoryId: string;
  categoryLabel: string;
  city: string;
  budget: number;
  engine: AnalysisReport['engine'];
  aiStatus: AiStatus;
  providerName?: string;
  model?: string;
  overallScore: number;
  overallLabel: string;
  recommendedPrice: number;
  directCostPerPortion: number;
  grossMarginPct: number;
  baseMonthlyProfit: number;
  topDistrict: string;
  topDistrictScore: number;
}

export interface ReportRecord extends ReportSummary {
  brief: IdeaBrief;
  report: AnalysisReport;
}

/* -------------------------------------------------------------------------- */
