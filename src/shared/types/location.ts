/** Generic location observations, weights, and area scoring types. */

export interface LocationObservation {
  source: 'osm' | 'baseline';
  activityCount?: number;
  transitCount?: number;
  displayName?: string;
  latitude?: number;
  longitude?: number;
  note?: string;
}

export interface LocationWeights {
  marketActivity: number;
  competition: number;
  access: number;
  audienceFit: number;
}

export interface LocationComponents {
  marketActivity: number;
  competition: number;
  access: number;
  audienceFit: number;
}

export type LocationTier = 'Top pick' | 'Strong option' | 'Worth exploring' | 'Backup';

export interface AreaScore {
  id: string;
  name: string;
  rank: number;
  score: number;
  tier: LocationTier;
  components: LocationComponents;
  raw: {
    activityCount?: number;
    transitCount?: number;
    source: 'osm' | 'baseline';
    displayName?: string;
    latitude?: number;
    longitude?: number;
  };
  strengths: string[];
  watchouts: string[];
  rationale: string;
}

export interface LocationAiPick {
  name: string;
  reason: string;
  suggestedMicroLocations: string[];
  watchouts: string[];
  matchedAreaId?: string;
}

export interface LocationResult {
  location: string;
  focusLabel: string;
  weights: LocationWeights;
  rows: AreaScore[];
  top: AreaScore[];
  dataNotes: string[];
  osmStatus: 'live' | 'fallback';
  generatedAt: string;
  aiStrategyNote?: string;
  channelFit?: string;
  aiPicks?: LocationAiPick[];
}
