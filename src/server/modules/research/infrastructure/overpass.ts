import type { LocationObservation } from '~/shared/types';
import type { MetaRepository, TextFetcher } from '~/server/modules/research/application/ports';

/**
 * Generic location observations via free OpenStreetMap services:
 * - Nominatim geocoding turns a free-text area into coordinates.
 * - Overpass counts local activity POIs and transit stops around those coordinates.
 * Public mirrors are often busy, so mirrors race in parallel and the first usable
 * JSON response wins (cached in SQLite). When unavailable, the caller falls back
 * to a neutral baseline.
 */

export const DEFAULT_RADIUS_METERS = 2_500;
export const NOMINATIM_TTL_MS = 30 * 24 * 60 * 60_000;
/** Nominatim's usage policy requires an identifying app User-Agent (browser-like strings are rejected). */
export const NOMINATIM_USER_AGENT = 'MarketPilot/0.2 (+https://github.com/ridhotamma/MarketPilot)';
export const OVERPASS_USER_AGENT = 'MarketPilot/0.2 (+https://github.com/ridhotamma/MarketPilot)';

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const UNAVAILABLE_KEY = 'overpass_unavailable_until';
const FAILURE_TTL_MS = 45 * 60_000;

export function nominatimSearchUrl(query: string): string {
  const params = new URLSearchParams({ format: 'jsonv2', limit: '1', q: query });
  return `https://nominatim.openstreetmap.org/search?${params.toString()}`;
}

export interface GeocodeResult {
  ok: boolean;
  latitude?: number;
  longitude?: number;
  displayName?: string;
  error?: string;
}

export async function geocodeArea(
  query: string,
  fetcher: TextFetcher,
  options: { refresh?: boolean } = {},
): Promise<GeocodeResult> {
  const trimmed = query.trim();
  if (!trimmed) return { ok: false, error: 'Area name is empty' };
  const result = await fetcher(nominatimSearchUrl(trimmed), {
    ttlMs: NOMINATIM_TTL_MS,
    timeoutMs: 8_000,
    refresh: options.refresh,
    headers: { accept: 'application/json', 'user-agent': NOMINATIM_USER_AGENT },
    cacheIf: (text) => {
      try {
        return Array.isArray(JSON.parse(text));
      } catch {
        return false;
      }
    },
  });
  if (!result.ok || !result.text) return { ok: false, error: result.error ?? 'Geocoding failed' };
  try {
    const parsed = JSON.parse(result.text) as { lat?: unknown; lon?: unknown; display_name?: unknown }[];
    if (!Array.isArray(parsed) || parsed.length === 0) return { ok: false, error: 'Location not found' };
    const top = parsed[0]!;
    const latitude = typeof top.lat === 'string' ? Number(top.lat) : typeof top.lat === 'number' ? top.lat : Number.NaN;
    const longitude = typeof top.lon === 'string' ? Number(top.lon) : typeof top.lon === 'number' ? top.lon : Number.NaN;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return { ok: false, error: 'Invalid geocoding result' };
    return {
      ok: true,
      latitude,
      longitude,
      ...(typeof top.display_name === 'string' && top.display_name.trim() ? { displayName: top.display_name.trim() } : {}),
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid geocoding response' };
  }
}

export function buildOverpassQuery(latitude: number, longitude: number, radiusMeters = DEFAULT_RADIUS_METERS): string {
  const radius = Math.max(50, Math.round(radiusMeters));
  const around = `(around:${radius},${latitude},${longitude})`;
  return `[out:json][timeout:25];(nwr["shop"]${around};nwr["amenity"]${around};nwr["office"]${around};nwr["leisure"]${around};nwr["tourism"]${around};)->.activity;(nwr["public_transport"]${around};nwr["highway"="bus_stop"]${around};nwr["railway"]${around};)->.transit;.activity out count;.transit out count;`;
}

export interface OverpassCounts {
  activityCount: number;
  transitCount: number;
}

/** Parse the two `out count` elements (activity then transit). Returns null on unusable payloads. */
export function parseOverpassCounts(text: string): OverpassCounts | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const elements = (parsed as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) return null;
  const counts: number[] = [];
  for (const element of elements as Record<string, any>[]) {
    const raw = element?.tags?.total;
    const value = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isFinite(value) && value >= 0) counts.push(Math.round(value));
  }
  if (counts.length < 2) return null;
  return { activityCount: counts[0]!, transitCount: counts[1]! };
}

function isUnavailable(state: MetaRepository, now: number): boolean {
  const raw = state.get(UNAVAILABLE_KEY);
  if (!raw) return false;
  const until = Number(raw);
  return Number.isFinite(until) && until > now;
}

export async function fetchOverpassCounts(
  latitude: number,
  longitude: number,
  fetcher: TextFetcher,
  overpassState: MetaRepository,
  options: { refresh?: boolean; timeoutMs?: number; radiusMeters?: number; offline?: boolean } = {},
): Promise<{ ok: boolean; counts?: OverpassCounts; error?: string }> {
  if (options.offline) return { ok: false, error: 'Offline mode is enabled' };
  const now = Date.now();
  if (!options.refresh && isUnavailable(overpassState, now)) {
    return { ok: false, error: 'Overpass API is temporarily unavailable (recently failed); using baseline' };
  }

  const query = buildOverpassQuery(latitude, longitude, options.radiusMeters);
  const body = new URLSearchParams({ data: query }).toString();
  const timeoutMs = options.timeoutMs ?? 40_000;
  const deadline = Date.now() + timeoutMs;

  const attempt = async (mirror: string, requestTimeoutMs: number): Promise<OverpassCounts> => {
    const result = await fetcher(mirror, {
      ttlMs: 24 * 60 * 60_000,
      timeoutMs: requestTimeoutMs,
      refresh: options.refresh,
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
        'user-agent': OVERPASS_USER_AGENT,
      },
      cacheIf: (text) => parseOverpassCounts(text) !== null,
    });
    if (!result.ok || !result.text) throw new Error(result.error ?? 'Overpass error');
    const counts = parseOverpassCounts(result.text);
    if (!counts) throw new Error('Overpass returned empty or incomplete data');
    return counts;
  };

  // Public Overpass mirrors are often busy and fail fast; retry the race a few times within the budget.
  let reasons: string[] = [];
  for (let attemptIndex = 0; attemptIndex < 3 && Date.now() < deadline; attemptIndex++) {
    if (attemptIndex > 0) await new Promise((resolve) => setTimeout(resolve, 400));
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const requestTimeoutMs = Math.min(20_000, remaining);
    try {
      const winner = await Promise.any(OVERPASS_MIRRORS.map((mirror) => attempt(mirror, requestTimeoutMs)));
      if (overpassState.get(UNAVAILABLE_KEY)) overpassState.delete(UNAVAILABLE_KEY);
      return { ok: true, counts: winner };
    } catch (error) {
      reasons =
        error instanceof AggregateError
          ? error.errors.map((entry) => (entry instanceof Error ? entry.message : String(entry)))
          : [error instanceof Error ? error.message : String(error)];
    }
  }

  overpassState.set(UNAVAILABLE_KEY, String(Date.now() + FAILURE_TTL_MS));
  return {
    ok: false,
    error: reasons.length ? `All Overpass mirrors failed: ${reasons.slice(0, 2).join('; ')}` : 'Overpass could not be reached',
  };
}

function geocodeQuery(areaName: string, location: string): string {
  const areaKey = areaName.trim().toLowerCase();
  const locationKey = location.trim().toLowerCase();
  return !locationKey || areaKey === locationKey || areaKey.includes(locationKey) ? areaName : `${areaName}, ${location}`;
}

/** Geocode an area and collect activity/transit POI counts; fall back to a baseline observation on failure. */
export async function observeArea(
  areaName: string,
  location: string,
  fetcher: TextFetcher,
  overpassState: MetaRepository,
  options: { refresh?: boolean; radiusMeters?: number } = {},
): Promise<LocationObservation> {
  const queries = [geocodeQuery(areaName, location)];
  // Neighborhoods are sometimes indexed without a generic suffix (e.g. "Alberta Arts District").
  const stripped = areaName.replace(/\s+(district|neighborhood|neighbourhood|area|quarter)$/i, '').trim();
  if (stripped && stripped !== areaName) {
    const fallbackQuery = geocodeQuery(stripped, location);
    if (!queries.includes(fallbackQuery)) queries.push(fallbackQuery);
  }

  let geocode: GeocodeResult = { ok: false, error: 'Geocoding failed' };
  for (const query of queries) {
    geocode = await geocodeArea(query, fetcher, { refresh: options.refresh });
    if (geocode.ok || geocode.error !== 'Location not found') break;
  }
  if (!geocode.ok || geocode.latitude === undefined || geocode.longitude === undefined) {
    return {
      source: 'baseline',
      ...(geocode.displayName ? { displayName: geocode.displayName } : {}),
      note: `Geocoding unavailable for "${areaName}" (${geocode.error ?? 'unknown error'}); neutral baseline used.`,
    };
  }
  const counts = await fetchOverpassCounts(geocode.latitude, geocode.longitude, fetcher, overpassState, {
    refresh: options.refresh,
    radiusMeters: options.radiusMeters,
  });
  if (!counts.ok || !counts.counts) {
    return {
      source: 'baseline',
      ...(geocode.displayName ? { displayName: geocode.displayName } : {}),
      latitude: geocode.latitude,
      longitude: geocode.longitude,
      note: `OpenStreetMap POIs unavailable for "${areaName}" (${counts.error ?? 'unknown error'}); neutral baseline used.`,
    };
  }
  return {
    source: 'osm',
    activityCount: counts.counts.activityCount,
    transitCount: counts.counts.transitCount,
    displayName: geocode.displayName ?? areaName,
    latitude: geocode.latitude,
    longitude: geocode.longitude,
  };
}
