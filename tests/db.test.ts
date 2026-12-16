import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createContainer } from '~/server/container';
import { closeDatabase, openDatabase, type Db } from '~/server/kernel/database';
import { DrizzleReportRepository, ReportService, summarizeReport } from '~/server/modules/reports';
import { DrizzleCacheRepository, DrizzleMetaRepository } from '~/server/modules/research';
import type { AnalysisReport } from '~/shared/types';

describe('SQLite persistence', () => {
  let db: Db;
  let report: AnalysisReport;
  let service: ReportService;

  beforeAll(async () => {
    db = openDatabase(':memory:');
    service = new ReportService(new DrizzleReportRepository(db));
    report = await createContainer({ db, env: {}, offline: true }).analysis.execute({
      brief: {
        idea: 'Palm sugar iced milk coffee for students',
        categoryId: 'coffee-drinks',
        city: 'Bandung City',
        budget: 25_000_000,
        channels: ['takeaway', 'delivery'],
      },
    });
  });

  afterAll(() => closeDatabase(db));

  test('saves, lists, gets, and summarizes reports', () => {
    const summary = service.save(report);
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

    const listed = service.list();
    expect(listed).toHaveLength(1);
    expect(listed[0]).toEqual(summary);
    expect(service.count()).toBe(1);

    const fetched = service.get(report.id)!;
    expect(fetched.id).toBe(report.id);
    expect(fetched.pricing.recommendedPrice).toBe(report.pricing.recommendedPrice);
    expect(fetched.brief.categoryId).toBe('coffee-drinks');
    expect(service.get('missing')).toBeNull();

    // Upsert keeps a single row
    service.save(report);
    expect(service.count()).toBe(1);
  });

  test('deletes single reports and clears all', () => {
    expect(service.delete('missing')).toBe(false);
    expect(service.delete(report.id)).toBe(true);
    expect(service.list()).toHaveLength(0);
    expect(service.get(report.id)).toBeNull();

    service.save(report);
    service.save({ ...report, id: 'rpt_second' });
    expect(service.count()).toBe(2);
    expect(service.clear()).toBe(2);
    expect(service.count()).toBe(0);
  });

  test('caches HTTP entries with expiry and pruning', () => {
    const cache = new DrizzleCacheRepository(db);
    const now = Date.now();
    expect(cache.get('k1')).toBeNull();
    cache.set({
      cacheKey: 'k1',
      url: 'https://example.com',
      status: 200,
      body: 'hello',
      fetchedAt: now,
      expiresAt: now + 60_000,
    });
    expect(cache.get('k1')).toMatchObject({ cacheKey: 'k1', status: 200, body: 'hello' });
    // Upsert
    cache.set({
      cacheKey: 'k1',
      url: 'https://example.com',
      status: 200,
      body: 'updated',
      fetchedAt: now,
      expiresAt: now + 120_000,
    });
    expect(cache.get('k1')?.body).toBe('updated');
    cache.set({
      cacheKey: 'k2',
      url: 'https://example.com/2',
      status: 200,
      body: 'old',
      fetchedAt: now - 1000,
      expiresAt: now - 10,
    });
    expect(cache.count()).toBe(2);
    expect(cache.pruneExpired(now)).toBe(1);
    expect(cache.count()).toBe(1);
    expect(cache.get('k2')).toBeNull();
    cache.delete('k1');
    expect(cache.count()).toBe(0);
  });

  test('stores metadata key/value pairs', () => {
    const meta = new DrizzleMetaRepository(db);
    expect(meta.get('overpass_unavailable_until')).toBeNull();
    meta.set('overpass_unavailable_until', '12345');
    expect(meta.get('overpass_unavailable_until')).toBe('12345');
    meta.set('overpass_unavailable_until', '67890');
    expect(meta.get('overpass_unavailable_until')).toBe('67890');
    meta.delete('overpass_unavailable_until');
    expect(meta.get('overpass_unavailable_until')).toBeNull();
  });
});
