import type { CogsDraft, MenuIdea, Persona, PriceBand, UnitsPerDay } from '~/shared/types';

export interface CategoryTemplate {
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
  cogsDraft: CogsDraft;
  personas: Persona[];
  menuIdeas: MenuIdea[];
  differentiators: string[];
  brandingIdeas: string[];
  searchTerms: string[];
  validationHooks: string[];
  notes: string[];
}

export interface AudienceWeights {
  students: number;
  youngProfessionals: number;
  families: number;
  tourists: number;
}
