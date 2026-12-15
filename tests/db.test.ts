import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { analyzeIdea } from '~/server/services/analysis';
import { openDatabase, type Db } from '~/server/db';
import {
  clearReports,
  countCacheEntries,
  countReports,
  deleteCacheEntry,
  deleteMeta,
  deleteReport,
  getCacheEntry,
  getMeta,
  getReport,
  listReports,
  pruneExpiredCache,
  saveReport,
  setCacheEntry,
  setMeta,
  summarizeReport,
} from '~/server/db';
import type { AnalysisReport } from '~/shared/types';

describe('SQLite persistence', () => {
  let db: Db;
  let report: AnalysisReport;

  beforeAll(async () => {
    db = openDatabase(':memory:');
    report = await analyzeIdea(
      { db, env: {}, offline: true },
      {
        brief: {
          idea: 'Palm sugar iced milk coffee for students',
          categoryId: 'coffee-drinks',
          city: 'Bandung City',
          budget: 25_000_000,
          channels: ['takeaway', 'delivery'],
        },
      },
    );
  });

  afterAll(() => db.close());

  test('saves, lists, gets, and summarizes reports', () => {
    const summary = saveReport(db, report);
    expect(summary.id).toBe(report.id);
    expect(summary.idea).toBe(report.brief.idea);
    expect(summary.categoryId).toBe('coffee-drinks');
    expect(summary.overallScore).toBe(report.scores.overall);
    expect(summary.recommendedPrice).toBe(report.pricing.recommendedPrice);
    expect(summary.topDistrict).toBe(report.location.top[0]!.name);
    expect(summary.baseMonthlyProfit).toBe(
      Math.round(report.cogs.result.scenarios.find((scenario) => scenario.key === 'base')!.profitMonthly),
    );
    expect(summarizeReport(report)).toEqual(summary);

    const listed = listReports(db);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toEqual(summary);
    expect(countReports(db)).toBe(1);

    const record = getReport(db, report.id)!;
    expect(record.id).toBe(report.id);
    expect(record.report.id).toBe(report.id);
    expect(record.report.pricing.recommendedPrice).toBe(report.pricing.recommendedPrice);
    expect(record.brief.categoryId).toBe('coffee-drinks');
    expect(getReport(db, 'missing')).toBeNull();

    // Upsert keeps a single row
    saveReport(db, report);
    expect(countReports(db)).toBe(1);
  });

  test('deletes single reports and clears all', () => {
    expect(deleteReport(db, 'missing')).toBe(false);
    expect(deleteReport(db, report.id)).toBe(true);
    expect(listReports(db)).toHaveLength(0);
    expect(getReport(db, report.id)).toBeNull();

    saveReport(db, report);
    saveReport(db, { ...report, id: 'rpt_second' });
    expect(countReports(db)).toBe(2);
    expect(clearReports(db)).toBe(2);
    expect(countReports(db)).toBe(0);
  });

  test('caches HTTP entries with expiry and pruning', () => {
    const now = Date.now();
    expect(getCacheEntry(db, 'k1')).toBeNull();
    setCacheEntry(db, {
      cacheKey: 'k1',
      url: 'https://example.com',
      status: 200,
      body: 'hello',
      fetchedAt: now,
      expiresAt: now + 60_000,
    });
    expect(getCacheEntry(db, 'k1')).toMatchObject({ cacheKey: 'k1', status: 200, body: 'hello' });
    // Upsert
    setCacheEntry(db, {
      cacheKey: 'k1',
      url: 'https://example.com',
      status: 200,
      body: 'updated',
      fetchedAt: now,
      expiresAt: now + 120_000,
    });
    expect(getCacheEntry(db, 'k1')?.body).toBe('updated');
    setCacheEntry(db, {
      cacheKey: 'k2',
      url: 'https://example.com/2',
      status: 200,
      body: 'old',
      fetchedAt: now - 1000,
      expiresAt: now - 10,
    });
    expect(countCacheEntries(db)).toBe(2);
    expect(pruneExpiredCache(db, now)).toBe(1);
    expect(countCacheEntries(db)).toBe(1);
    expect(getCacheEntry(db, 'k2')).toBeNull();
    deleteCacheEntry(db, 'k1');
    expect(countCacheEntries(db)).toBe(0);
  });

  test('stores metadata key/value pairs', () => {
    expect(getMeta(db, 'overpass_unavailable_until')).toBeNull();
    setMeta(db, 'overpass_unavailable_until', '12345');
    expect(getMeta(db, 'overpass_unavailable_until')).toBe('12345');
    setMeta(db, 'overpass_unavailable_until', '67890');
    expect(getMeta(db, 'overpass_unavailable_until')).toBe('67890');
    deleteMeta(db, 'overpass_unavailable_until');
    expect(getMeta(db, 'overpass_unavailable_until')).toBeNull();
  });
});
