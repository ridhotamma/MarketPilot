import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createApp } from '~/server/app';
import { closeDatabase, openDatabase, type Db } from '~/server/kernel/database';
import type { AnalysisReport } from '~/shared/types';

const BRIEF = {
  idea: 'Open a neighborhood bike repair shop with same-day service',
  categoryId: 'local-services',
  location: 'Portland, Oregon',
  regionCode: 'US',
  budget: 10_000,
  channels: ['in-person', 'online'],
  areas: ['Downtown Portland', 'Alberta Arts District'],
};

describe('Elysia API', () => {
  let db: Db;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    db = openDatabase(':memory:');
    const mockFetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/chat/completions')) {
        return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { message: `unexpected fetch ${url}` } }), { status: 500 });
    }) as typeof fetch;
    app = createApp({ db, env: {}, offline: true, fetchImpl: mockFetch });
  });

  afterAll(() => closeDatabase(db));

  async function call(method: string, path: string, options: { body?: unknown; origin?: string } = {}) {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.origin) headers.origin = options.origin;
    const response = await app.handle(
      new Request(`http://localhost:8787${path}`, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      }),
    );
    const text = await response.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      // non-JSON body
    }
    return { response, json, text };
  }

  test('health and config endpoints describe the generic app', async () => {
    const health = await call('GET', '/api/health');
    expect(health.response.status).toBe(200);
    expect(health.json).toMatchObject({ ok: true, name: 'MarketPilot', version: '0.2.0' });

    const config = await call('GET', '/api/config');
    expect(config.response.status).toBe(200);
    expect(config.json.providers).toHaveLength(13);
    expect(config.json.categories).toHaveLength(9);
    expect(config.json.sources).toHaveLength(6);
    expect(config.json.city).toBeUndefined();
    expect(config.json.examples).toHaveLength(5);
    expect(config.json.offline).toBe(true);
    expect(config.json.env.autoProviderId).toBeNull();
    expect(config.json.categories.some((category: { id: string }) => category.id === 'local-services')).toBe(true);
    expect(config.json.categories.some((category: { id: string }) => category.id === 'saas')).toBe(true);
    expect(config.json.categories.some((category: { id: string }) => category.id === 'fried-chicken')).toBe(false);

    const sources = await call('GET', '/api/sources');
    expect(sources.json.sources).toHaveLength(6);
    expect(sources.json.labels.news).toBe('News & media');
    expect(sources.json.labels.maps).toBe('Maps & place data');
  });

  test('blocks non-local origins and sets CORS headers for local origins', async () => {
    const blocked = await call('GET', '/api/health', { origin: 'https://evil.example' });
    expect(blocked.response.status).toBe(403);
    expect(blocked.json.code).toBe('forbidden_origin');

    const local = await call('GET', '/api/health', { origin: 'http://localhost:8787' });
    expect(local.response.status).toBe(200);
    expect(local.response.headers.get('access-control-allow-origin')).toBe('http://localhost:8787');
  });

  test('validates and sanitizes the brief with TypeBox', async () => {
    const tooShort = await call('POST', '/api/analyze', { body: { brief: { idea: 'x' } } });
    expect(tooShort.response.status).toBe(422);
    expect(tooShort.json.code).toBe('validation_error');
    expect(Array.isArray(tooShort.json.details)).toBe(true);
    expect(tooShort.json.details.length).toBeGreaterThan(0);

    // Unknown fields are stripped by Elysia's TypeBox sanitization and never reach the domain layer.
    const extraField = await call('POST', '/api/analyze', { body: { brief: { ...BRIEF, unexpected: true, regionCode: 'us' } } });
    expect(extraField.response.status).toBe(200);
    expect(extraField.json.report.brief.idea).toBe(BRIEF.idea);
    expect(extraField.json.report.brief.regionCode).toBe('US');
    expect('unexpected' in extraField.json.report.brief).toBe(false);
    await call('DELETE', '/api/reports');

    const missingLocation = await call('POST', '/api/analyze', { body: { brief: { ...BRIEF, location: '' } } });
    expect(missingLocation.response.status).toBe(422);
    expect(missingLocation.json.code).toBe('validation_error');

    const badRegion = await call('POST', '/api/analyze', { body: { brief: { ...BRIEF, regionCode: 'USA' } } });
    expect(badRegion.response.status).toBe(422);
    expect(badRegion.json.code).toBe('validation_error');
  });

  test('runs an analysis, persists it, and serves report history CRUD', async () => {
    const analyzed = await call('POST', '/api/analyze', { body: { brief: BRIEF } });
    expect(analyzed.response.status).toBe(200);
    const report = analyzed.json.report as AnalysisReport;
    expect(report.id).toMatch(/^rpt_/);
    expect(report.ai.status).toBe('local');
    expect(report.engine).toBe('local');
    expect(report.brief.location).toBe(BRIEF.location);
    expect(report.location.rows).toHaveLength(2);

    const listed = await call('GET', '/api/reports');
    expect(listed.response.status).toBe(200);
    expect(listed.json.reports).toHaveLength(1);
    expect(listed.json.reports[0]).toMatchObject({
      id: report.id,
      idea: BRIEF.idea,
      location: BRIEF.location,
      overallScore: report.scores.overall,
    });

    const fetched = await call('GET', `/api/reports/${report.id}`);
    expect(fetched.response.status).toBe(200);
    expect(fetched.json.report.id).toBe(report.id);
    expect(fetched.json.report.brief.idea).toBe(BRIEF.idea);

    const missing = await call('GET', '/api/reports/rpt_missing');
    expect(missing.response.status).toBe(404);
    expect(missing.json.code).toBe('not_found');

    const deletedMissing = await call('DELETE', '/api/reports/rpt_missing');
    expect(deletedMissing.response.status).toBe(404);

    const deleted = await call('DELETE', `/api/reports/${report.id}`);
    expect(deleted.response.status).toBe(200);
    expect(deleted.json).toEqual({ deleted: true, id: report.id });

    await call('POST', '/api/analyze', { body: { brief: BRIEF } });
    await call('POST', '/api/analyze', { body: { brief: { ...BRIEF, idea: 'Offer a bookkeeping subscription for studios' } } });
    expect((await call('GET', '/api/reports')).json.reports).toHaveLength(2);
    const cleared = await call('DELETE', '/api/reports');
    expect(cleared.response.status).toBe(200);
    expect(cleared.json.deleted).toBe(2);
    expect((await call('GET', '/api/reports')).json.reports).toHaveLength(0);
  });

  test('streams SSE progress events and persists the final report', async () => {
    const response = await app.handle(
      new Request('http://localhost:8787/api/analyze/stream', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:8787' },
        body: JSON.stringify({ brief: BRIEF }),
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:8787');

    const raw = await response.text();
    const events = raw
      .split('\n\n')
      .map((chunk) =>
        chunk
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('\n'),
      )
      .filter(Boolean)
      .map(
        (payload) =>
          JSON.parse(payload) as { type: string; stage?: string; status?: string; report?: AnalysisReport; message?: string },
      );

    const progress = events.filter((event) => event.type === 'progress');
    expect(progress[0]).toMatchObject({ stage: 'signals', status: 'active' });
    expect(progress.some((event) => event.stage === 'location' && event.status === 'done')).toBe(true);
    expect(progress.some((event) => event.stage === 'ai' && event.status === 'done')).toBe(true);
    expect(progress.some((event) => event.stage === 'calc' && event.status === 'done')).toBe(true);
    expect(progress[progress.length - 1]).toMatchObject({ stage: 'finalize', status: 'done' });

    const finalEvent = events.find((event) => event.type === 'report');
    expect(finalEvent?.report?.brief.idea).toBe(BRIEF.idea);
    const id = finalEvent!.report!.id;
    expect((await call('GET', `/api/reports/${id}`)).response.status).toBe(200);
  });

  test('tests AI connections through the provider layer', async () => {
    const auto = await call('POST', '/api/ai/test', { body: { settings: { provider: 'auto' } } });
    expect(auto.response.status).toBe(200);
    expect(auto.json.ok).toBe(false);
    expect(auto.json.code).toBe('no_key');

    const ok = await call('POST', '/api/ai/test', {
      body: { settings: { provider: 'custom', baseUrl: 'http://mock.local/v1', model: 'mock-model', apiKey: 'test-key' } },
    });
    expect(ok.response.status).toBe(200);
    expect(ok.json.ok).toBe(true);
    expect(ok.json.providerId).toBe('custom');
    expect(ok.json.model).toBe('mock-model');
  });

  test('refuses local URLs on the scrape endpoint without fetching', async () => {
    const result = await call('POST', '/api/scrape', { body: { url: 'http://127.0.0.1:8787/api/config' } });
    expect(result.response.status).toBe(200);
    expect(result.json.ok).toBe(false);
    expect(result.json.code).toBe('invalid_url');
  });
});
