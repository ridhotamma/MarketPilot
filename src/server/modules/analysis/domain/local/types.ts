import type { CostModelDraft, EconomicsResult, IdeaBrief, LocationResult, ResearchBundle } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';

export interface LocalContext {
  brief: IdeaBrief;
  template: BusinessTemplate;
  research: ResearchBundle;
  location: LocationResult;
}

export interface BaselinePricing {
  draft: CostModelDraft;
  baseResult: EconomicsResult;
  recommendedPrice: number;
  marketPrice: number;
  priceMin: number;
  priceMax: number;
  targetMarginPct: number;
}
