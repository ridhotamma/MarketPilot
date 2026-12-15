/** Bandung districts and location scoring types. */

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
