import type {
  AreaScore,
  IdeaBrief,
  LocationComponents,
  LocationObservation,
  LocationResult,
  LocationTier,
  LocationWeights,
} from '~/shared/types';
import { clamp, slugify } from '~/shared/format';
import { COMPONENT_LABELS, DEFAULT_CHANNELS, getChannelWeights } from '~/shared/location/weights';

export function normalizeAreaKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Candidate areas come from optional brief areas, falling back to the main location. */
export function getCandidateAreas(brief: Pick<IdeaBrief, 'location' | 'areas'>): string[] {
  const main = brief.location.trim() || 'Local market';
  const raw = (brief.areas ?? []).map((area) => area.trim()).filter(Boolean);
  const candidates = raw.length > 0 ? raw : [main];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const candidate of candidates) {
    const key = normalizeAreaKey(candidate);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(candidate);
  }
  return unique.length > 0 ? unique : [main];
}

export function findAreaObservation(
  observations: Record<string, LocationObservation> | null | undefined,
  area: string,
): LocationObservation | undefined {
  if (!observations) return undefined;
  if (observations[area]) return observations[area];
  const key = normalizeAreaKey(area);
  for (const [candidate, observation] of Object.entries(observations)) {
    if (normalizeAreaKey(candidate) === key) return observation;
  }
  return undefined;
}

function isLiveObservation(observation: LocationObservation | undefined): observation is LocationObservation {
  return Boolean(observation && observation.source === 'osm');
}

function round1(value: number): number {
  return Math.round(clamp(value, 0, 100) * 10) / 10;
}

function tierFor(score: number): LocationTier {
  if (score >= 70) return 'Top pick';
  if (score >= 60) return 'Strong option';
  if (score >= 50) return 'Worth exploring';
  return 'Backup';
}

export interface LocationScoreOptions {
  observations?: Record<string, LocationObservation> | null;
  channels?: IdeaBrief['channels'];
  budget?: number;
}

export function calculateLocationScores(
  brief: Pick<IdeaBrief, 'location' | 'areas' | 'channels' | 'budget'>,
  options: LocationScoreOptions = {},
): LocationResult {
  const candidates = getCandidateAreas(brief);
  const channels = options.channels ?? brief.channels;
  const budget = options.budget ?? brief.budget ?? 0;
  const { weights, focusLabel } = getChannelWeights(channels.length > 0 ? channels : DEFAULT_CHANNELS, budget);
  const observations = options.observations ?? {};

  const resolved = candidates.map((area) => ({ area, observation: findAreaObservation(observations, area) }));
  const live = resolved.filter((entry) => isLiveObservation(entry.observation));
  const maxActivity = Math.max(0, ...live.map((entry) => Math.max(0, entry.observation!.activityCount ?? 0)));
  const maxTransit = Math.max(0, ...live.map((entry) => Math.max(0, entry.observation!.transitCount ?? 0)));

  const rows: AreaScore[] = resolved.map(({ area, observation }, index) => {
    const idBase = slugify(area) || `area-${index + 1}`;
    const id = candidates.slice(0, index).some((other) => (slugify(other) || `area-${candidates.indexOf(other) + 1}`) === idBase)
      ? `${idBase}-${index + 1}`
      : idBase;
    const liveObs = isLiveObservation(observation) ? observation : undefined;
    const activity = Math.max(0, liveObs?.activityCount ?? 0);
    const transit = Math.max(0, liveObs?.transitCount ?? 0);
    const activityRatio = maxActivity > 0 ? activity / maxActivity : 0;
    const transitRatio = maxTransit > 0 ? transit / maxTransit : 0;

    const components: LocationComponents = liveObs
      ? {
          marketActivity: round1(20 + 80 * activityRatio),
          competition: round1(85 - 45 * activityRatio),
          access: round1(20 + 80 * transitRatio),
          audienceFit: round1(45 + 25 * activityRatio + 20 * transitRatio),
        }
      : {
          marketActivity: 50,
          competition: 50,
          access: 50,
          audienceFit: 50,
        };

    const score =
      Math.round(
        (Object.keys(weights) as (keyof LocationWeights)[]).reduce((sum, key) => sum + components[key] * weights[key], 0) * 10,
      ) / 10;

    const sorted = (Object.keys(components) as (keyof LocationComponents)[])
      .map((key) => ({ key, value: components[key] }))
      .sort((a, b) => b.value - a.value);
    const strengths = sorted
      .filter((component) => component.value >= 60)
      .slice(0, 2)
      .map((component) => `${COMPONENT_LABELS[component.key]} (${round1(component.value)}/100)`);
    if (strengths.length === 0) {
      strengths.push(
        liveObs
          ? `Balanced profile — strongest signal is ${COMPONENT_LABELS[sorted[0]!.key]} (${sorted[0]!.value}/100)`
          : 'Neutral baseline across all four components — no live place data yet',
      );
    }

    const watchouts: string[] = [];
    if (!liveObs) {
      watchouts.push('No live OpenStreetMap observation for this area — score uses a neutral baseline.');
      if (observation?.note) watchouts.push(observation.note);
    } else {
      if ((liveObs.activityCount ?? 0) === 0)
        watchouts.push('No mapped activity POIs inside the sampled radius; verify the area in person.');
      if ((liveObs.transitCount ?? 0) === 0) watchouts.push('No mapped transit stops inside the sampled radius.');
      if (components.competition < 50) watchouts.push('High relative activity suggests a crowded competitive set.');
      if (components.audienceFit < 55) watchouts.push('Audience fit signal is thin — test demand directly with target buyers.');
      if (watchouts.length === 0)
        watchouts.push('No major location risk flagged by the available data; verify in person before committing.');
    }

    const displayName = liveObs?.displayName ?? area;
    const rationale = liveObs
      ? `${displayName}: ${activity} activity POIs and ${transit} transit POIs inside the sampled OpenStreetMap radius. Weighted score ${score}/100 for ${focusLabel.toLowerCase()} focus; top component is ${COMPONENT_LABELS[sorted[0]!.key]} (${sorted[0]!.value}/100).`
      : `${area} uses the neutral 50/100 baseline because no live OpenStreetMap observation is available. Ranking is a planning placeholder for ${focusLabel.toLowerCase()} focus until live place data or field checks are added.`;

    return {
      id,
      name: area,
      rank: 0,
      score,
      tier: 'Worth exploring',
      components,
      raw: {
        ...(liveObs
          ? {
              activityCount: activity,
              transitCount: transit,
              source: 'osm' as const,
              ...(liveObs.displayName ? { displayName: liveObs.displayName } : {}),
              ...(typeof liveObs.latitude === 'number' ? { latitude: liveObs.latitude } : {}),
              ...(typeof liveObs.longitude === 'number' ? { longitude: liveObs.longitude } : {}),
            }
          : {
              source: 'baseline' as const,
              ...(observation?.displayName ? { displayName: observation.displayName } : {}),
            }),
      },
      strengths,
      watchouts,
      rationale,
    };
  });

  const indexed = rows.map((row, index) => ({ row, index }));
  indexed.sort((a, b) => b.row.score - a.row.score || a.index - b.index);
  indexed.forEach(({ row }, index) => {
    row.rank = index + 1;
    row.tier = tierFor(row.score);
  });
  const sortedRows = indexed.map((entry) => entry.row);

  const liveCount = live.length;
  const fallbackCount = resolved.length - liveCount;
  const dataNotes = [
    `Comparing ${sortedRows.length} candidate area${sortedRows.length === 1 ? '' : 's'}: ${sortedRows.map((row) => row.name).join(', ')}.`,
    liveCount > 0
      ? `Live OpenStreetMap observations were used for ${liveCount} of ${sortedRows.length} areas (© OpenStreetMap contributors, ODbL). Activity counts cover shops, amenities, offices, and leisure POIs; transit counts cover public transport, bus stops, and rail stations inside the sampled radius.`
      : 'OpenStreetMap observations were unavailable; every area uses a neutral 50/100 baseline across market activity, competitive room, access, and audience fit.',
    liveCount > 0 && fallbackCount > 0
      ? `${fallbackCount} area${fallbackCount === 1 ? '' : 's'} without live observations fall back to the neutral 50/100 baseline.`
      : '',
    'Scores are relative to the listed candidate areas, not absolute market statistics. Component weights adapt to selected channels and budget.',
    'Validate foot traffic, rent, access, and local regulations in person before committing to a location.',
  ].filter(Boolean);

  return {
    location: brief.location.trim() || 'Local market',
    focusLabel,
    weights,
    rows: sortedRows,
    top: sortedRows.slice(0, 3),
    dataNotes,
    osmStatus: liveCount > 0 ? 'live' : 'fallback',
    generatedAt: new Date().toISOString(),
  };
}
