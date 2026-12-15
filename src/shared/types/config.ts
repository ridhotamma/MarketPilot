/** API configuration and analysis progress DTOs. */
import type { PriceBand } from './brief';
import type { UnitsPerDay } from './cogs';
import type { ProviderPreset } from './ai';
import type { SourceCategory, SourceDef } from './research';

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
