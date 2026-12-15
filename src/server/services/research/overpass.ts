import type { Db } from '~/server/db';
import { deleteMeta, getMeta, setMeta } from '~/server/db';
import type { TextFetcher } from '~/server/services/research/http-client';

/**
 * OpenStreetMap POI density via the free Overpass API.
 * Public mirrors are often busy, so mirrors race in parallel and the first usable
 * JSON response wins (cached in SQLite for 24h). When all mirrors fail, the caller
 * falls back to the editorial baseline density.
 */

export const BANDUNG_BBOX = { south: -6.9698, west: 107.5453, north: -6.8368, east: 107.7395 };

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const AMENITY_REGEX = '^(restaurant|cafe|fast_food|food_court|ice_cream|bakery)$';
const UNAVAILABLE_KEY = 'overpass_unavailable_until';
const FAILURE_TTL_MS = 45 * 60_000;

export function buildOverpassQuery(bbox = BANDUNG_BBOX): string {
  return `[out:json][timeout:25];nwr["amenity"~"${AMENITY_REGEX}"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});out center;`;
}

export interface OsmPoint {
  lat: number;
  lon: number;
  kind?: string;
}

/** Parse Overpass JSON into points. Returns null when the payload is not usable. */
export function parseOverpassResponse(text: string): OsmPoint[] | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const elements = (json as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) return null;
  const points: OsmPoint[] = [];
  for (const element of elements as Record<string, any>[]) {
    const lat =
      typeof element?.lat === 'number' ? element.lat : typeof element?.center?.lat === 'number' ? element.center.lat : null;
    const lon =
      typeof element?.lon === 'number' ? element.lon : typeof element?.center?.lon === 'number' ? element.center.lon : null;
    if (lat !== null && lon !== null) {
      points.push({ lat, lon, ...(typeof element?.tags?.amenity === 'string' ? { kind: element.tags.amenity } : {}) });
    }
  }
  return points;
}

function isUnavailable(db: Db, now: number): boolean {
  const raw = getMeta(db, UNAVAILABLE_KEY);
  if (!raw) return false;
  const until = Number(raw);
  return Number.isFinite(until) && until > now;
}

export async function fetchOsmFoodPois(
  fetcher: TextFetcher,
  db: Db,
  options: { refresh?: boolean; timeoutMs?: number; offline?: boolean } = {},
): Promise<{ ok: boolean; points: OsmPoint[]; source?: string; error?: string }> {
  if (options.offline) return { ok: false, points: [], error: 'Offline mode is enabled' };
  const now = Date.now();
  if (!options.refresh && isUnavailable(db, now)) {
    return { ok: false, points: [], error: 'Overpass API is temporarily unavailable (recently failed); using baseline' };
  }

  const query = buildOverpassQuery();
  const body = new URLSearchParams({ data: query }).toString();
  const timeoutMs = options.timeoutMs ?? 7_000;

  const attempt = async (mirror: string): Promise<{ points: OsmPoint[]; source: string }> => {
    const result = await fetcher(mirror, {
      ttlMs: 24 * 60 * 60_000,
      timeoutMs,
      refresh: options.refresh,
      method: 'POST',
      body,
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      // Overpass sometimes returns a 200 HTML error page when a mirror is busy.
      cacheIf: (text) => {
        const points = parseOverpassResponse(text);
        return points !== null && points.length >= 30;
      },
    });
    if (!result.ok || !result.text) throw new Error(result.error ?? 'Overpass error');
    const points = parseOverpassResponse(result.text);
    if (!points || points.length < 30) throw new Error('Overpass returned empty or incomplete data');
    return { points, source: mirror };
  };

  try {
    const winner = await Promise.any(OVERPASS_MIRRORS.map((mirror) => attempt(mirror)));
    // Clear failure marker on success.
    if (getMeta(db, UNAVAILABLE_KEY)) deleteMeta(db, UNAVAILABLE_KEY);
    return { ok: true, points: winner.points, source: winner.source };
  } catch (error) {
    setMeta(db, UNAVAILABLE_KEY, String(Date.now() + FAILURE_TTL_MS));
    const reasons =
      error instanceof AggregateError
        ? error.errors.map((entry) => (entry instanceof Error ? entry.message : String(entry)))
        : [];
    return {
      ok: false,
      points: [],
      error: reasons.length ? `All Overpass mirrors failed: ${reasons.slice(0, 2).join('; ')}` : 'Overpass could not be reached',
    };
  }
}
