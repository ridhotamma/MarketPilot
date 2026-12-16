import { describe, expect, test } from 'bun:test';
import {
  calculateLocationScores,
  findAreaObservation,
  getCandidateAreas,
  getChannelWeights,
  normalizeAreaKey,
} from '~/shared/location';
import type { Channel, LocationObservation } from '~/shared/types';

const ALL_CHANNELS: Channel[] = ['online', 'in-person', 'delivery', 'partnerships'];

describe('candidate areas and observations', () => {
  test('defaults to the main location and deduplicates optional areas', () => {
    expect(getCandidateAreas({ location: '  Portland, Oregon ', areas: [] })).toEqual(['Portland, Oregon']);
    expect(getCandidateAreas({ location: 'Austin, Texas', areas: undefined })).toEqual(['Austin, Texas']);
    expect(
      getCandidateAreas({
        location: 'Austin, Texas',
        areas: [' Downtown ', 'downtown', 'North Side', '  '],
      }),
    ).toEqual(['Downtown', 'North Side']);
  });

  test('finds observations case-insensitively and normalizes keys', () => {
    expect(normalizeAreaKey('  Downtown,   Portland! ')).toBe('downtown portland');
    const observations: Record<string, LocationObservation> = {
      'Downtown Portland': { source: 'osm', activityCount: 10 },
    };
    expect(findAreaObservation(observations, 'downtown portland')?.activityCount).toBe(10);
    expect(findAreaObservation(observations, 'Nowhere')).toBeUndefined();
  });
});

describe('getChannelWeights', () => {
  test('weights sum to 1 and follow selected channels', () => {
    for (const channels of [ALL_CHANNELS, ['delivery'], ['partnerships'], ['online', 'in-person']] as Channel[][]) {
      const { weights, focusLabel } = getChannelWeights(channels, 20_000);
      const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
      expect(total).toBeGreaterThan(0.995);
      expect(total).toBeLessThan(1.005);
      expect(focusLabel.length).toBeGreaterThan(0);
    }
    const online = getChannelWeights(['online'], 20_000).weights;
    const inPerson = getChannelWeights(['in-person'], 20_000).weights;
    const delivery = getChannelWeights(['delivery'], 20_000).weights;
    expect(inPerson.access).toBeGreaterThan(online.access);
    expect(inPerson.marketActivity).toBeGreaterThan(online.marketActivity);
    expect(online.audienceFit).toBeGreaterThan(inPerson.audienceFit);
    expect(delivery.access).toBeGreaterThan(online.access);
    expect(getChannelWeights(['in-person', 'online'], 20_000).focusLabel).toContain('In person');
    expect(getChannelWeights(['in-person', 'online'], 20_000).focusLabel).toContain('Online');
  });

  test('smaller budgets put more weight on access', () => {
    const low = getChannelWeights(['in-person'], 500).weights.access;
    const mid = getChannelWeights(['in-person'], 5_000).weights.access;
    const high = getChannelWeights(['in-person'], 100_000).weights.access;
    expect(low).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(high);
  });
});

describe('calculateLocationScores', () => {
  const brief = {
    location: 'Portland, Oregon',
    areas: ['Downtown Portland', 'Alberta Arts District', 'East Portland'],
    channels: ALL_CHANNELS,
    budget: 10_000,
  };

  test('uses an explicit neutral baseline when no observations exist', () => {
    const first = calculateLocationScores(brief, {});
    const second = calculateLocationScores(brief, {});
    expect(first.rows).toHaveLength(3);
    expect(first.rows.map((row) => row.name)).toEqual(second.rows.map((row) => row.name));
    expect(first.rows.map((row) => row.rank)).toEqual([1, 2, 3]);
    expect(first.top).toHaveLength(3);
    expect(first.osmStatus).toBe('fallback');
    for (const row of first.rows) {
      expect(row.score).toBe(50);
      expect(row.tier).toBe('Worth exploring');
      expect(row.components).toEqual({ marketActivity: 50, competition: 50, access: 50, audienceFit: 50 });
      expect(row.raw.source).toBe('baseline');
      expect(row.watchouts.join(' ')).toContain('neutral baseline');
    }
    expect(first.dataNotes.join(' ')).toContain('neutral 50/100 baseline');
    expect(first.dataNotes.join(' ')).toContain('OpenStreetMap');
    expect(first.location).toBe('Portland, Oregon');
  });

  test('uses live OSM observations to compute all four components', () => {
    const observations: Record<string, LocationObservation> = {
      'Downtown Portland': {
        source: 'osm',
        activityCount: 120,
        transitCount: 30,
        displayName: 'Downtown Portland, OR',
        latitude: 45.52,
        longitude: -122.68,
      },
      'Alberta Arts District': {
        source: 'osm',
        activityCount: 30,
        transitCount: 60,
        displayName: 'Alberta Arts District, Portland, OR',
        latitude: 45.56,
        longitude: -122.64,
      },
      'East Portland': {
        source: 'baseline',
        note: 'Geocoding failed',
      },
    };
    const result = calculateLocationScores(brief, { observations });
    expect(result.osmStatus).toBe('live');
    const downtown = result.rows.find((row) => row.name === 'Downtown Portland')!;
    const alberta = result.rows.find((row) => row.name === 'Alberta Arts District')!;
    const east = result.rows.find((row) => row.name === 'East Portland')!;

    expect(downtown.components).toEqual({ marketActivity: 100, competition: 40, access: 60, audienceFit: 80 });
    expect(alberta.components).toEqual({ marketActivity: 40, competition: 73.8, access: 100, audienceFit: 71.3 });
    expect(downtown.raw).toMatchObject({
      source: 'osm',
      activityCount: 120,
      transitCount: 30,
      displayName: 'Downtown Portland, OR',
      latitude: 45.52,
      longitude: -122.68,
    });
    expect(east.components).toEqual({ marketActivity: 50, competition: 50, access: 50, audienceFit: 50 });
    expect(east.watchouts.join(' ')).toContain('Geocoding failed');
    expect(result.rows[0]!.score).toBeGreaterThanOrEqual(result.rows[1]!.score);
    expect(result.rows.slice(1).every((row) => row.score <= 100)).toBe(true);
    expect(result.top).toHaveLength(3);
    expect(downtown.rationale).toContain('activity POIs');
    expect(result.dataNotes.join(' ')).toContain('Live OpenStreetMap observations were used for 2 of 3 areas');
    expect(result.dataNotes.join(' ')).toContain('fall back to the neutral 50/100 baseline');
  });

  test('single-location brief works without explicit areas', () => {
    const result = calculateLocationScores({
      location: 'Reykjavik, Iceland',
      channels: ['online'],
      budget: 1_000,
    });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]!.name).toBe('Reykjavik, Iceland');
    expect(result.top[0]!.name).toBe('Reykjavik, Iceland');
    expect(result.focusLabel).toBe('Online');
  });
});
