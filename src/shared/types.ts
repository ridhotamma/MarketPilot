/**
 * Shared domain types used by the Bun server, the browser app, and tests.
 * Keep this file free of runtime dependencies so it can be imported anywhere.
 */

export type Channel = 'dine-in' | 'takeaway' | 'delivery' | 'catering';

export const CHANNEL_LABELS: Record<Channel, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
  catering: 'Catering',
};

export const CHANNELS: Channel[] = ['dine-in', 'takeaway', 'delivery', 'catering'];

export interface ManualSignalInput {
  title?: string;
  url?: string;
  text?: string;
}

export interface IdeaBrief {
  idea: string;
  categoryId: string;
  city: string;
  budget: number;
  targetPrice?: number;
  channels: Channel[];
  notes?: string;
  manualSignals?: ManualSignalInput[];
}

export interface PriceBand {
  budget: [number, number];
  standard: [number, number];
  premium: [number, number];
}

/* -------------------------------------------------------------------------- */
/* COGS / pricing                                                             */
/* -------------------------------------------------------------------------- */

export interface Ingredient {
  id: string;
  name: string;
  qtyPerPortion: number;
  unit: string;
  packPrice: number;
  packSize: number;
  packUnit: string;
}

export interface FixedCosts {
  rent: number;
  salaries: number;
  utilities: number;
  equipmentDepreciation: number;
  marketing: number;
  other: number;
}

export interface UnitsPerDay {
  conservative: number;
  base: number;
  optimistic: number;
}

export interface CogsInput {
  ingredients: Ingredient[];
  packagingCostPerPortion: number;
  laborCostPerPortion: number;
  utilityCostPerPortion: number;
  overheadCostPerPortion: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  fixedCostsMonthly: FixedCosts;
  sellingPrice: number;
  targetMarginPct: number;
  unitsPerDay: UnitsPerDay;
  operatingDaysPerMonth: number;
}

/** Editable cost draft: produced by the category template or refined by AI. */
export interface CogsDraft {
  categoryLabel?: string;
  ingredients: Ingredient[];
  packagingCostPerPortion: number;
  laborCostPerPortion: number;
  utilityCostPerPortion: number;
  overheadCostPerPortion: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  targetMarginPct?: number;
  fixedCostsMonthly?: Partial<FixedCosts>;
  unitsPerDay?: Partial<UnitsPerDay>;
  notes?: string;
  assumptions?: string[];
}

export interface IngredientBreakdown extends Ingredient {
  costPerPortion: number;
  sharePct: number;
  warning?: string;
}

export interface PriceLadderRow {
  label: string;
  marginPct: number;
  price: number;
  profitPerPortion: number;
}

export type ScenarioKey = 'conservative' | 'base' | 'optimistic';

export interface ScenarioResult {
  key: ScenarioKey;
  label: string;
  unitsPerDay: number;
  unitsPerMonth: number;
  revenueMonthly: number;
  cogsMonthly: number;
  feesMonthly: number;
  fixedMonthly: number;
  profitMonthly: number;
  profitYearly: number;
  netMarginPct: number;
}

export interface CogsResult {
  ingredientCostPerPortion: number;
  wastageCostPerPortion: number;
  directCostPerPortion: number;
  feesPerPortion: number;
  totalCostPerPortion: number;
  sellingPrice: number;
  grossProfitPerPortion: number;
  grossMarginPct: number;
  netProfitPerPortion: number;
  netMarginPct: number;
  foodCostPct: number;
  targetMarginPrice: number;
  recommendedPriceRounded: number;
  minimumHealthyPrice: number;
  contributionMarginPerPortion: number;
  breakEvenUnitsPerMonth: number | null;
  breakEvenRevenueMonthly: number | null;
  breakEvenUnitsPerDay: number | null;
  fixedCostsMonthlyTotal: number;
  ingredientBreakdown: IngredientBreakdown[];
  priceLadder: PriceLadderRow[];
  scenarios: ScenarioResult[];
  warnings: string[];
  isValid: boolean;
}

/* -------------------------------------------------------------------------- */
/* Bandung districts & location scoring                                       */
/* -------------------------------------------------------------------------- */

export interface SegmentAffinity {
  students: number;
  youngProfessionals: number;
  families: number;
  tourists: number;
}

export interface DistrictProfile {
  id: string;
  code: string;
  name: string;
  population2024: number;
  growthPct: number;
  latitude: number;
  longitude: number;
  character: string;
  hotspots: string[];
  segments: SegmentAffinity;
  /** Editorial index 0–100: activity hubs, offices, tourism, malls, markets. */
  commercialIndex: number;
  /** Editorial index 0–100: higher = more expensive rent / space. */
  rentIndex: number;
  /** Editorial index 0–100: baseline culinary density (augmented by OSM when live). */
  foodDensity: number;
  accessIndex: number;
  deliveryIndex: number;
  notes: string;
}

export interface LocationWeights {
  population: number;
  growth: number;
  audience: number;
  traffic: number;
  competition: number;
  rentAffordability: number;
  access: number;
  delivery: number;
}

export interface LocationComponents {
  population: number;
  growth: number;
  audience: number;
  traffic: number;
  competition: number;
  rentAffordability: number;
  access: number;
  delivery: number;
}

export type LocationTier = 'Top priority' | 'Strong candidate' | 'Worth considering' | 'Secondary';

export interface DistrictScore {
  id: string;
  name: string;
  code: string;
  rank: number;
  score: number;
  tier: LocationTier;
  population2024: number;
  growthPct: number;
  character: string;
  hotspots: string[];
  components: LocationComponents;
  raw: {
    commercialIndex: number;
    rentIndex: number;
    foodDensity: number;
    accessIndex: number;
    deliveryIndex: number;
    osmFoodCount?: number;
  };
  strengths: string[];
  watchouts: string[];
  rationale: string;
  segments: SegmentAffinity;
}

export interface LocationAiPick {
  name: string;
  reason: string;
  suggestedMicroLocations: string[];
  watchouts: string[];
  matchedDistrictId?: string;
}

export interface LocationResult {
  weights: LocationWeights;
  focusLabel: string;
  rows: DistrictScore[];
  top: DistrictScore[];
  dataNotes: string[];
  osmStatus: 'live' | 'fallback';
  osmMatchedCount?: number;
  generatedAt: string;
  aiStrategyNote?: string;
  channelFit?: string;
  aiPicks?: LocationAiPick[];
}

/* -------------------------------------------------------------------------- */
/* Research sources & signals                                                 */
/* -------------------------------------------------------------------------- */

export type SourceCategory =
  | 'food-review'
  | 'business-media'
  | 'official-data'
  | 'trends'
  | 'maps'
  | 'aggregator'
  | 'community';

export type SourceEngine =
  | 'direct-rss'
  | 'google-news'
  | 'google-news-rss'
  | 'trends-rss'
  | 'overpass'
  | 'reddit-json'
  | 'embedded'
  | 'reference';

export type SourceCredibility = 'official' | 'credible-media' | 'community' | 'platform';

export interface SourceDef {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  region: 'national' | 'bandung' | 'west-java' | 'indonesia' | 'global';
  credibility: SourceCredibility;
  description: string;
  engine: SourceEngine;
  feedUrl?: string;
  filterFeed?: boolean;
  googleNewsSite?: string;
  tags: string[];
  note?: string;
}

export type SignalType = 'news' | 'trend' | 'official' | 'poi' | 'manual' | 'review' | 'community';

export interface ResearchSignal {
  id: string;
  sourceId: string;
  sourceName: string;
  type: SignalType;
  title: string;
  snippet?: string;
  url?: string;
  publishedAt?: string;
  relevance: number;
  tags?: string[];
}

export interface TrendKeyword {
  keyword: string;
  approxTraffic?: string;
  matched: boolean;
}

export interface SourceStat {
  id: string;
  name: string;
  count: number;
  status: 'ok' | 'empty' | 'error' | 'skipped';
  note?: string;
}

export interface ResearchBundle {
  generatedAt: string;
  queryTerms: string[];
  signals: ResearchSignal[];
  trendKeywords: TrendKeyword[];
  sourceStats: SourceStat[];
  trendsStatus: 'ok' | 'error';
  poiStatus: 'live' | 'fallback';
  osmCounts?: Record<string, number>;
  momentum: {
    signalCount: number;
    recent30dCount: number;
    sourceCount: number;
    matchedTrendCount: number;
    score: number;
  };
  topKeywords: { word: string; count: number }[];
  notes: string[];
}

export interface ResearchSourceInfo {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  region: string;
  credibility: SourceCredibility;
  description: string;
  count: number;
  status: SourceStat['status'];
  note?: string;
}

/* -------------------------------------------------------------------------- */
/* AI analysis shape                                                          */
/* -------------------------------------------------------------------------- */

export type RiskSeverity = 'low' | 'medium' | 'high';
export type PriceSensitivity = 'low' | 'medium' | 'high';
export type Confidence = 'low' | 'medium' | 'high';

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
/* AI provider layer                                                          */
/* -------------------------------------------------------------------------- */

export type ProviderProtocol = 'openai' | 'anthropic' | 'gemini';

export interface ProviderPreset {
  id: string;
  name: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  envKeys: string[];
  requiresKey: boolean;
  local?: boolean;
  description: string;
  keyUrl?: string;
}

export interface LlmSettings {
  provider: string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export type LlmErrorCode =
  | 'no_key'
  | 'auth'
  | 'rate_limit'
  | 'quota'
  | 'not_found'
  | 'network'
  | 'timeout'
  | 'bad_response'
  | 'config'
  | 'validation';

export interface TestConnectionResult {
  ok: boolean;
  providerId?: string;
  providerName?: string;
  model?: string;
  latencyMs?: number;
  error?: string;
  code?: LlmErrorCode;
}

/* -------------------------------------------------------------------------- */
/* API config & progress                                                      */
/* -------------------------------------------------------------------------- */

export type ProgressStage = 'signals' | 'location' | 'ai' | 'calc' | 'finalize';

export interface ProgressEvent {
  stage: ProgressStage;
  status: 'active' | 'done' | 'error';
  detail?: string;
}

export interface CategoryOption {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  priceBand: PriceBand;
  suggestedPrice: number;
  demand: UnitsPerDay;
}

export interface DistrictSummary {
  id: string;
  code: string;
  name: string;
  population2024: number;
  growthPct: number;
  hotspots: string[];
  character: string;
}

export interface CityInfo {
  id: string;
  name: string;
  province: string;
  population2024: number;
  growthPct: number;
  areaKm2: number;
  districtCount: number;
  populationSource: string;
  populationSourceUrl: string;
  populationNote: string;
  districts: DistrictSummary[];
}

export interface ExampleIdea {
  idea: string;
  categoryId: string;
  label: string;
}

export interface AppConfig {
  app: { name: string; version: string; tagline: string };
  providers: ProviderPreset[];
  env: { configured: Record<string, boolean>; autoProviderId: string | null };
  categories: CategoryOption[];
  city: CityInfo;
  sources: SourceDef[];
  sourceCategoryLabels: Record<SourceCategory, string>;
  examples: ExampleIdea[];
  offline: boolean;
}
