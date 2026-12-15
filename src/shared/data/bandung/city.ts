import type { DistrictProfile } from '~/shared/types';

/**
 * Bandung City — 30 districts.
 *
 * Official figures (2024 population, 2020–2024 growth) come from:
 *   BPS Kota Bandung, "Kota Bandung Dalam Angka 2025" (Bandung Municipality in Figures 2025),
 *   Table 3.1.1 — https://bandungkota.bps.go.id
 *
 * Every other field (segments, commercialIndex, rentIndex, foodDensity, accessIndex,
 * deliveryIndex, hotspots, character, notes) is an editorial planning estimate compiled
 * for PasarPilot and labelled as such in the UI. Live OpenStreetMap POI counts can
 * augment the density index when Overpass is reachable.
 */

export const BANDUNG_CITY = {
  id: 'bandung',
  name: 'Bandung City',
  province: 'West Java',
  population2024: 2_528_163,
  growthPct: 0.91,
  areaKm2: 167.31,
  districtCount: 30,
  populationSource:
    'BPS Kota Bandung, Bandung Municipality in Figures 2025 — Table 3.1.1 (2024 figures, 2020–2035 population projection)',
  populationSourceUrl: 'https://bandungkota.bps.go.id',
  populationNote:
    '2024 figures follow the BPS population projection. Civil registry (Dukcapil) totals differ slightly because of methodology.',
};
