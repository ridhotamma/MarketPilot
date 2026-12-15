import type { DistrictProfile } from '~/shared/types';
import { BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { clamp } from '~/shared/format';

export interface OsmPoiPoint {
  lat: number;
  lon: number;
  kind?: string;
}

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
