import type {
  Channel,
  DistrictProfile,
  IdeaBrief,
  LocationComponents,
  LocationResult,
  LocationTier,
  LocationWeights,
  DistrictScore,
  SegmentAffinity,
} from '~/shared/types';
import { BANDUNG_CITY, BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { CATEGORY_AUDIENCE_WEIGHTS, getCategory } from '~/shared/data/categories';
import { clamp, formatNumber, formatPercent } from '~/shared/format';

export interface OsmPoiPoint {
  lat: number;
  lon: number;
  kind?: string;
}

const CHANNEL_WEIGHTS: Record<Channel, LocationWeights> = {
  'dine-in': {
    audience: 0.25, population: 0.1, growth: 0.05, traffic: 0.25,
    competition: 0.1, rentAffordability: 0.1, access: 0.1, delivery: 0.05,
  },
  takeaway: {
    audience: 0.2, population: 0.2, growth: 0.05, traffic: 0.15,
    competition: 0.15, rentAffordability: 0.1, access: 0.05, delivery: 0.1,
  },
  delivery: {
    audience: 0.15, population: 0.25, growth: 0.05, traffic: 0.05,
    competition: 0.15, rentAffordability: 0.15, access: 0.05, delivery: 0.15,
  },
  catering: {
    audience: 0.25, population: 0.25, growth: 0.05, traffic: 0.1,
    competition: 0.1, rentAffordability: 0.05, access: 0.15, delivery: 0.05,
  },
};

const DEFAULT_CHANNELS: Channel[] = ['takeaway', 'delivery', 'dine-in'];

export const COMPONENT_LABELS: Record<keyof LocationComponents, string> = {
  population: 'population base',
  growth: 'population growth',
  audience: 'buyer segment fit',
  traffic: 'commercial traffic',
  competition: 'competitive room',
  rentAffordability: 'rent affordability',
  access: 'location access',
  delivery: 'delivery readiness',
};

export const COMPONENT_ORDER: (keyof LocationComponents)[] = [
  'audience', 'traffic', 'population', 'competition', 'rentAffordability', 'growth', 'access', 'delivery',
];

export const CHANNEL_FOCUS_LABEL: Record<Channel, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
  catering: 'Catering',
};

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Assign each OpenStreetMap POI to its nearest district centroid. */
export function assignPoisToDistricts(
  points: OsmPoiPoint[],
  districts: DistrictProfile[] = BANDUNG_DISTRICTS,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lon)) continue;
    let bestId: string | null = null;
    let bestDistance = Infinity;
    for (const district of districts) {
      const distance = haversineKm(point.lat, point.lon, district.latitude, district.longitude);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = district.id;
      }
    }
    if (bestId && bestDistance <= 5) counts[bestId] = (counts[bestId] ?? 0) + 1;
  }
  return counts;
}

export function osmDensityScores(counts: Record<string, number>): Record<string, number> {
  const values = Object.values(counts);
  const max = Math.max(0, ...values);
  const total = values.reduce((sum, value) => sum + value, 0);
  if (max <= 0 || total < 30) return {};
  const scores: Record<string, number> = {};
  for (const district of BANDUNG_DISTRICTS) {
    scores[district.id] = Math.round(clamp(((counts[district.id] ?? 0) / max) * 100, 0, 100));
  }
  return scores;
}

export function getChannelWeights(channels: Channel[], budget: number): { weights: LocationWeights; focusLabel: string } {
  const selected = channels.length > 0 ? channels : DEFAULT_CHANNELS;
  const base: LocationWeights = {
    population: 0, growth: 0, audience: 0, traffic: 0, competition: 0, rentAffordability: 0, access: 0, delivery: 0,
  };
  for (const channel of selected) {
    const weights = CHANNEL_WEIGHTS[channel];
    for (const key of Object.keys(base) as (keyof LocationWeights)[]) {
      base[key] += weights[key] / selected.length;
    }
  }
  // Smaller budgets need affordable rent; bigger budgets can afford prime locations.
  const rentModifier = budget < 15_000_000 ? 1.6 : budget < 40_000_000 ? 1.15 : budget >= 75_000_000 ? 0.7 : 1;
  base.rentAffordability *= rentModifier;
  const total = Object.values(base).reduce((sum, value) => sum + value, 0);
  const weights = {} as LocationWeights;
  for (const key of Object.keys(base) as (keyof LocationWeights)[]) {
    weights[key] = Math.round((base[key] / total) * 1000) / 1000;
  }
  const focusLabel = selected.map((channel) => CHANNEL_FOCUS_LABEL[channel]).join(' + ');
  return { weights, focusLabel };
}

function audienceScore(segments: SegmentAffinity, weights: SegmentAffinity): number {
  return (['students', 'youngProfessionals', 'families', 'tourists'] as const).reduce(
    (sum, key) => sum + segments[key] * weights[key],
    0,
  );
}

function normalize(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 50);
  return values.map((value) => ((value - min) / (max - min)) * 100);
}

export interface LocationScoreOptions {
  osmCounts?: Record<string, number> | null;
  channels?: Channel[];
  budget?: number;
}

function tierFor(index: number, score: number): LocationTier {
  if (index < 3 || score >= 68) return 'Top priority';
  if (score >= 58) return 'Strong candidate';
  if (score >= 50) return 'Worth considering';
  return 'Secondary';
}

export function calculateLocationScores(
  brief: Pick<IdeaBrief, 'categoryId' | 'channels' | 'budget'>,
  options: LocationScoreOptions = {},
): LocationResult {
  const districts = BANDUNG_DISTRICTS;
  const category = getCategory(brief.categoryId);
  const audienceWeights = CATEGORY_AUDIENCE_WEIGHTS[category.id] ?? CATEGORY_AUDIENCE_WEIGHTS.general!;
  const channels = brief.channels.length > 0 ? brief.channels : DEFAULT_CHANNELS;
  const { weights, focusLabel } = getChannelWeights(channels, brief.budget);

  const osmScores = options.osmCounts ? osmDensityScores(options.osmCounts) : {};
  const osmMatched = Object.keys(osmScores).length > 0;
  const effectiveDensity = new Map<string, number>();
  for (const district of districts) {
    const base = district.foodDensity;
    effectiveDensity.set(
      district.id,
      osmMatched && osmScores[district.id] !== undefined
        ? Math.round(base * 0.3 + osmScores[district.id]! * 0.7)
        : base,
    );
  }

  const populationScores = normalize(districts.map((district) => Math.log(district.population2024)));
  const growthValues = districts.map((district) => district.growthPct);
  const minGrowth = Math.min(...growthValues);
  const maxGrowth = Math.max(...growthValues);
  const growthScore = (growth: number) =>
    clamp(20 + ((growth - minGrowth) / (maxGrowth - minGrowth || 1)) * 80, 0, 100);

  const rows: DistrictScore[] = districts.map((district, index) => {
    const density = effectiveDensity.get(district.id) ?? district.foodDensity;
    const components: LocationComponents = {
      population: Math.round(populationScores[index]! * 10) / 10,
      growth: Math.round(growthScore(district.growthPct) * 10) / 10,
      audience: Math.round(audienceScore(district.segments, audienceWeights) * 10) / 10,
      traffic: district.commercialIndex,
      competition: Math.round(clamp(100 - density, 0, 100) * 10) / 10,
      rentAffordability: clamp(100 - district.rentIndex, 0, 100),
      access: district.accessIndex,
      delivery: district.deliveryIndex,
    };
    const rawScore = (Object.keys(weights) as (keyof LocationWeights)[]).reduce(
      (sum, key) => sum + components[key] * weights[key],
      0,
    );
    const score = Math.round(rawScore * 10) / 10;

    const sorted = (Object.keys(components) as (keyof LocationComponents)[])
      .map((key) => ({ key, value: components[key] }))
      .sort((a, b) => b.value - a.value);
    const strengths = sorted
      .filter((item) => item.value >= 60)
      .slice(0, 3)
      .map((item) => `${COMPONENT_LABELS[item.key]} (${Math.round(item.value)}/100)`);
    if (strengths.length === 0) strengths.push(`${COMPONENT_LABELS[sorted[0]!.key]} (${Math.round(sorted[0]!.value)}/100)`);

    const watchouts: string[] = [];
    if (district.rentIndex >= 75) watchouts.push(`Rent and space costs tend to be high (rent index ${district.rentIndex}/100)`);
    if (density >= 75) watchouts.push(`Culinary competition is dense (density index ${density}/100)`);
    if (district.commercialIndex < 50) watchouts.push('Commercial traffic is still emerging — rely on delivery and local communities');
    if (district.accessIndex < 64) watchouts.push('Limited public transport access — consider a spot near a main road');
    if (district.deliveryIndex < 70) watchouts.push('Delivery reach is relatively limited');
    if (watchouts.length === 0) watchouts.push('No major risk flags; field validation of foot traffic is still recommended');

    const rationale = `${district.character}. Strongest factors: ${COMPONENT_LABELS[sorted[0]!.key]} (${Math.round(sorted[0]!.value)}/100) and ${COMPONENT_LABELS[sorted[1]!.key]} (${Math.round(sorted[1]!.value)}/100). Population ${formatNumber(district.population2024)} (growing ${formatPercent(district.growthPct, 2)} per year).`;

    return {
      id: district.id,
      name: district.name,
      code: district.code,
      rank: 0,
      score,
      tier: 'Secondary',
      population2024: district.population2024,
      growthPct: district.growthPct,
      character: district.character,
      hotspots: district.hotspots,
      components,
      raw: {
        commercialIndex: district.commercialIndex,
        rentIndex: district.rentIndex,
        foodDensity: density,
        accessIndex: district.accessIndex,
        deliveryIndex: district.deliveryIndex,
        ...(options.osmCounts && options.osmCounts[district.id] !== undefined ? { osmFoodCount: options.osmCounts[district.id] } : {}),
      },
      strengths,
      watchouts,
      rationale,
      segments: district.segments,
    };
  });

  rows.sort((a, b) => b.score - a.score || b.population2024 - a.population2024);
  rows.forEach((row, index) => {
    row.rank = index + 1;
    row.tier = tierFor(index, row.score);
  });

  const dataNotes = [
    `Population and growth: ${BANDUNG_CITY.populationSource}.`,
    'Buyer segment fit, commercial traffic, rent, culinary density, access, and delivery indices are PasarPilot editorial estimates (0–100 scale), not official statistics.',
    osmMatched
      ? `Culinary density was augmented by OpenStreetMap food & drink POI counts (Overpass API): ${formatNumber(Object.values(options.osmCounts ?? {}).reduce((a, b) => a + b, 0))} mapped POIs (© OpenStreetMap contributors, ODbL).`
      : 'OpenStreetMap POI data (Overpass) was unavailable for this run; culinary density uses the editorial baseline. Try refresh later to enrich it.',
  ];

  return {
    weights,
    focusLabel,
    rows,
    top: rows.slice(0, 3),
    dataNotes,
    osmStatus: osmMatched ? 'live' : 'fallback',
    ...(osmMatched ? { osmMatchedCount: Object.values(options.osmCounts ?? {}).reduce((a, b) => a + b, 0) } : {}),
    generatedAt: new Date().toISOString(),
  };
}
