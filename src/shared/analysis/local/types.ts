import type { CogsDraft, CogsResult, IdeaBrief, LocationResult, ResearchBundle } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';

export interface LocalContext {
  brief: IdeaBrief;
  category: CategoryTemplate;
  research: ResearchBundle;
  location: LocationResult;
}

export interface BaselinePricing {
  draft: CogsDraft;
  baseResult: CogsResult;
  recommendedPrice: number;
  marketPrice: number;
  priceMin: number;
  priceMax: number;
  targetMarginPct: number;
}
