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
    headers: { accept: 'application/json' },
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
  const timeoutMs = options.timeoutMs ?? 8_000;

  const attempt = async (mirror: string): Promise<{ counts: OverpassCounts; source: string }> => {
    const result = await fetcher(mirror, {
      ttlMs: 24 * 60 * 60_000,
      timeoutMs,
      refresh: options.refresh,
      method: 'POST',
      body,
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      cacheIf: (text) => parseOverpassCounts(text) !== null,
    });
    if (!result.ok || !result.text) throw new Error(result.error ?? 'Overpass error');
    const counts = parseOverpassCounts(result.text);
    if (!counts) throw new Error('Overpass returned empty or incomplete data');
    return { counts, source: mirror };
  };

  try {
    const winner = await Promise.any(OVERPASS_MIRRORS.map((mirror) => attempt(mirror)));
    if (overpassState.get(UNAVAILABLE_KEY)) overpassState.delete(UNAVAILABLE_KEY);
    return { ok: true, counts: winner.counts };
  } catch (error) {
    overpassState.set(UNAVAILABLE_KEY, String(Date.now() + FAILURE_TTL_MS));
    const reasons =
      error instanceof AggregateError
        ? error.errors.map((entry) => (entry instanceof Error ? entry.message : String(entry)))
        : [];
    return {
      ok: false,
      error: reasons.length ? `All Overpass mirrors failed: ${reasons.slice(0, 2).join('; ')}` : 'Overpass could not be reached',
    };
  }
}

/** Geocode an area and collect activity/transit POI counts; fall back to a baseline observation on failure. */
export async function observeArea(
  areaName: string,
  location: string,
  fetcher: TextFetcher,
  overpassState: MetaRepository,
  options: { refresh?: boolean; radiusMeters?: number } = {},
): Promise<LocationObservation> {
  const areaKey = areaName.trim().toLowerCase();
  const locationKey = location.trim().toLowerCase();
  const query = !locationKey || areaKey === locationKey || areaKey.includes(locationKey) ? areaName : `${areaName}, ${location}`;
  const geocode = await geocodeArea(query, fetcher, { refresh: options.refresh });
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
