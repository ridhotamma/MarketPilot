import { describe, expect, test } from 'bun:test';
import { BANDUNG_CITY, BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import {
  assignPoisToDistricts,
  calculateLocationScores,
  getChannelWeights,
  haversineKm,
  osmDensityScores,
} from '~/shared/location';
import type { Channel } from '~/shared/types';

const ALL_CHANNELS: Channel[] = ['dine-in', 'takeaway', 'delivery'];

describe('Bandung dataset', () => {
  test('contains the 30 official districts and the BPS 2024 population total', () => {
    expect(BANDUNG_DISTRICTS).toHaveLength(30);
    expect(new Set(BANDUNG_DISTRICTS.map((district) => district.id)).size).toBe(30);
    const total = BANDUNG_DISTRICTS.reduce((sum, district) => sum + district.population2024, 0);
    expect(total).toBe(BANDUNG_CITY.population2024);
    expect(total).toBe(2_528_163);
    for (const district of BANDUNG_DISTRICTS) {
      expect(district.population2024).toBeGreaterThan(20_000);
      expect(district.growthPct).toBeGreaterThan(0);
      expect(district.hotspots.length).toBeGreaterThanOrEqual(3);
      expect(district.code).toMatch(/^32\.73\.\d{2}$/);
    }
  });
});

describe('getChannelWeights', () => {
  test('weights sum to 1 and follow the selected channels', () => {
    for (const channels of [ALL_CHANNELS, ['delivery'], ['catering'], ['dine-in', 'takeaway']] as Channel[][]) {
      const { weights, focusLabel } = getChannelWeights(channels, 20_000_000);
      const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
      expect(total).toBeGreaterThan(0.995);
      expect(total).toBeLessThan(1.005);
      expect(focusLabel.length).toBeGreaterThan(0);
    }
    const dineIn = getChannelWeights(['dine-in'], 20_000_000).weights;
    const delivery = getChannelWeights(['delivery'], 20_000_000).weights;
    expect(dineIn.traffic).toBeGreaterThan(delivery.traffic);
    expect(delivery.population).toBeGreaterThan(dineIn.population);
    expect(delivery.delivery).toBeGreaterThan(dineIn.delivery);
  });

  test('smaller budgets put more weight on rent affordability', () => {
    const low = getChannelWeights(ALL_CHANNELS, 5_000_000).weights;
    const mid = getChannelWeights(ALL_CHANNELS, 25_000_000).weights;
    const high = getChannelWeights(ALL_CHANNELS, 100_000_000).weights;
    expect(low.rentAffordability).toBeGreaterThan(mid.rentAffordability);
    expect(mid.rentAffordability).toBeGreaterThan(high.rentAffordability);
  });
});

describe('calculateLocationScores', () => {
  const brief = { categoryId: 'fried-chicken', channels: ALL_CHANNELS, budget: 15_000_000 };

  test('ranks all 30 districts deterministically with a top-priority top three', () => {
    const first = calculateLocationScores(brief, {});
    const second = calculateLocationScores(brief, {});
    expect(first.rows).toHaveLength(30);
    expect(first.rows.map((row) => row.name)).toEqual(second.rows.map((row) => row.name));
    expect(first.rows[0]!.score).toBeGreaterThanOrEqual(first.rows[1]!.score);
    expect(first.rows.every((row, index) => row.rank === index + 1)).toBe(true);
    expect(first.top).toHaveLength(3);
    expect(first.top.every((row) => row.tier === 'Top priority')).toBe(true);
    expect(first.rows.slice(3).every((row) => row.tier !== 'Top priority')).toBe(true);
    expect(first.rows.every((row) => row.score > 0 && row.score <= 100 && row.hotspots.length > 0)).toBe(true);
    expect(first.osmStatus).toBe('fallback');
    expect(first.dataNotes.join(' ')).toContain('BPS');
  });

  test('different categories and channels change weights and rankings', () => {
    const warung = calculateLocationScores(
      { categoryId: 'fried-chicken', channels: ['takeaway', 'delivery'], budget: 8_000_000 },
      {},
    );
    const coffee = calculateLocationScores(
      { categoryId: 'coffee-drinks', channels: ['dine-in', 'takeaway'], budget: 40_000_000 },
      {},
    );
    expect(warung.rows[0]!.name).not.toBe(coffee.rows[0]!.name);
    expect(warung.rows.find((row) => row.id === 'coblong')!.components.audience).toBeGreaterThan(
      warung.rows.find((row) => row.id === 'sumur-bandung')!.components.audience,
    );
    expect(coffee.focusLabel).toContain('Dine-in');
  });

  test('live OSM POI counts change density, competition, and status', () => {
    const points: { lat: number; lon: number }[] = [];
    const coblong = BANDUNG_DISTRICTS.find((district) => district.id === 'coblong')!;
    for (let index = 0; index < 120; index++)
      points.push({ lat: coblong.latitude + (index % 5) * 0.0005, lon: coblong.longitude + (index % 3) * 0.0005 });
    for (const id of ['buahbatu', 'kiaracondong', 'ujungberung']) {
      const district = BANDUNG_DISTRICTS.find((item) => item.id === id)!;
      for (let index = 0; index < 30; index++)
        points.push({ lat: district.latitude + (index % 4) * 0.0004, lon: district.longitude - (index % 4) * 0.0004 });
    }
    points.push({ lat: -7.5, lon: 108.5 });

    const counts = assignPoisToDistricts(points);
    expect(counts.coblong).toBe(120);
    expect(counts.buahbatu).toBe(30);
    expect(Object.values(counts).reduce((sum, value) => sum + value, 0)).toBe(210);

    const scores = osmDensityScores(counts);
    expect(scores.coblong).toBe(100);
    expect(scores.buahbatu).toBe(25);

    const fallback = calculateLocationScores(brief, {});
    const live = calculateLocationScores(brief, { osmCounts: counts });
    expect(live.osmStatus).toBe('live');
    expect(live.osmMatchedCount).toBe(210);
    const row = live.rows.find((item) => item.id === 'coblong')!;
    expect(row.raw.osmFoodCount).toBe(120);
    expect(row.raw.foodDensity).toBeGreaterThan(fallback.rows.find((item) => item.id === 'coblong')!.raw.foodDensity);
    expect(row.components.competition).toBeLessThan(fallback.rows.find((item) => item.id === 'coblong')!.components.competition);
    expect(live.dataNotes.join(' ')).toContain('OpenStreetMap');
  });

  test('too few OSM POIs are rejected and distance math is sane', () => {
    expect(osmDensityScores({ coblong: 10 })).toEqual({});
    expect(haversineKm(-6.9, 107.6, -6.9, 107.6)).toBe(0);
    expect(haversineKm(-6.9, 107.6, -6.95, 107.65)).toBeGreaterThan(5);
  });
});
