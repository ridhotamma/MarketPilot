import type { CostModelDraft, OfferIdea, Persona, PriceBand, UnitsPerDay } from '~/shared/types';

export interface BusinessTemplate {
  id: string;
  label: string;
  shortLabel: string;
  keywords: string[];
  synonyms: string[];
  description: string;
  priceBand: PriceBand;
  suggestedPrice: number;
  demand: UnitsPerDay;
  targetMarginPct: number;
  costModelDraft: CostModelDraft;
  personas: Persona[];
  offerIdeas: OfferIdea[];
  differentiators: string[];
  brandingIdeas: string[];
  searchTerms: string[];
  validationHooks: string[];
  notes: string[];
}
