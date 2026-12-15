import { Elysia } from 'elysia';
import type { AppConfig, ExampleIdea, LlmSettings, ProgressEvent } from '~/shared/types';
import { BANDUNG_CITY, BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { CATEGORIES, CATEGORY_OPTIONS, getCategory } from '~/shared/data/categories';
import { PROVIDER_PRESETS } from '~/shared/llm/presets';
import { SOURCE_CATEGORY_LABELS, SOURCE_REGISTRY } from '~/shared/research/sources';
import { REPORT_VERSION, InputError } from '~/shared/analysis/brief';
import type { Db } from '~/server/db';
import { clearReports, deleteReport, getReport, listReports, saveReport } from '~/server/db/reports';
import { createTextFetcher } from '~/server/services/research/http-client';
import { scrapeArticle } from '~/server/services/research/scrape';
import { getEnvStatus, testConnection } from '~/server/services/llm/client';
import { analyzeIdea } from '~/server/services/analysis';
import {
  AnalyzeBodySchema,
  ReportIdParamsSchema,
  ScrapeBodySchema,
  TestConnectionBodySchema,
} from '~/server/schemas';

export interface AppDeps {
  db: Db;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  offline?: boolean;
}

const EXAMPLES: ExampleIdea[] = [
  { idea: 'Sell smashed fried chicken with garlic chili oil and jumbo portions', categoryId: 'fried-chicken', label: 'Fried chicken' },
  { idea: 'Palm sugar iced milk coffee for students and office workers', categoryId: 'coffee-drinks', label: 'Coffee drinks' },
  { idea: 'Creamy seblak with mozzarella topping for late-night cravings', categoryId: 'spicy-snacks', label: 'Spicy snacks' },
  { idea: 'Chicken mentai dimsum and frozen packs for families', categoryId: 'dimsum-frozen', label: 'Dimsum' },
  { idea: 'Chicken sambal matah rice bowls for office lunches', categoryId: 'healthy-bowls', label: 'Healthy bowls' },
];

function isLocalOrigin(origin: string | null): boolean {
  if (!origin) return true; // curl / same-origin requests without an Origin header
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '600',
    vary: 'Origin',
  };
}

function sanitizeSettings(raw: Partial<LlmSettings> | null | undefined): LlmSettings | null {
  if (!raw) return null;
  const trim = (value?: string) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const provider = trim(raw.provider) ?? 'auto';
  const apiKey = trim(raw.apiKey);
  const model = trim(raw.model);
  const baseUrl = trim(raw.baseUrl);
  return {
    provider,
    ...(apiKey ? { apiKey } : {}),
    ...(model ? { model } : {}),
    ...(baseUrl ? { baseUrl } : {}),
  };
}

function buildConfig(deps: AppDeps): AppConfig {
  const env = deps.env ?? process.env;
  const offline = deps.offline ?? env.PASARPILOT_OFFLINE === '1';
  return {
    app: {
      name: 'PasarPilot',
      version: REPORT_VERSION,
      tagline: 'Business idea, pricing, COGS, and location research for Bandung — powered by free data and any AI provider.',
    },
    providers: PROVIDER_PRESETS,
    env: getEnvStatus(env),
    categories: CATEGORY_OPTIONS.map((option) => {
      const category = getCategory(option.id);
      return {
        id: option.id,
        label: option.label,
        shortLabel: option.shortLabel,
        description: category.description,
        priceBand: category.priceBand,
        suggestedPrice: category.suggestedPrice,
        demand: category.demand,
      };
    }),
    city: {
      ...BANDUNG_CITY,
      districts: BANDUNG_DISTRICTS.map((district) => ({
        id: district.id,
        code: district.code,
        name: district.name,
        population2024: district.population2024,
        growthPct: district.growthPct,
        hotspots: district.hotspots,
        character: district.character,
      })),
    },
    sources: SOURCE_REGISTRY,
    sourceCategoryLabels: SOURCE_CATEGORY_LABELS,
    examples: EXAMPLES,
    offline,
  };
}

function validationDetails(error: unknown): { path?: string; message: string }[] {
  const all = (error as { all?: { path?: string; summary?: string; message?: string }[] })?.all;
  if (Array.isArray(all)) return all.slice(0, 8).map((item) => ({ path: item.path, message: item.summary ?? item.message ?? 'Invalid value' }));
  return [{ message: error instanceof Error ? error.message : 'Invalid request' }];
}

/**
 * Creates the Elysia API application (prefix /api). Exported as a factory so tests
 * can inject an in-memory SQLite database, environment, offline flag, and fetch mock.
 */
export function createApp(deps: AppDeps) {
  const env = deps.env ?? process.env;
  const offline = deps.offline ?? env.PASARPILOT_OFFLINE === '1';
  const runtime = { db: deps.db, env, fetchImpl: deps.fetchImpl, offline };

  const app = new Elysia({ prefix: '/api' })
    .onRequest(({ request, set }) => {
      const origin = request.headers.get('origin');
      if (!isLocalOrigin(origin)) {
        set.status = 403;
        set.headers['content-type'] = 'application/json; charset=utf-8';
        return { error: 'Origin not allowed. This API is for local use only.', code: 'forbidden_origin' };
      }
      set.headers['x-content-type-options'] = 'nosniff';
      set.headers['referrer-policy'] = 'same-origin';
      if (origin) Object.assign(set.headers, corsHeaders(origin));
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }
    })
    .onError(({ code, error, set }) => {
      if (code === 'VALIDATION') {
        set.status = 422;
        return { error: 'Validation failed.', code: 'validation_error', details: validationDetails(error) };
      }
      if (error instanceof InputError) {
        set.status = 400;
        return { error: error.message, code: error.code };
      }
      set.status = (set.status as number) >= 400 ? (set.status as number) : 500;
      return {
        error: error instanceof Error ? error.message : 'Unexpected server error.',
        code: 'internal_error',
      };
    })
    .get('/health', () => ({ ok: true, name: 'PasarPilot', version: REPORT_VERSION, time: new Date().toISOString() }))
    .get('/config', () => buildConfig(deps))
    .get('/sources', () => ({ sources: SOURCE_REGISTRY, labels: SOURCE_CATEGORY_LABELS }))
    .post('/ai/test', async ({ body }) => testConnection(sanitizeSettings(body.settings), { env, fetchImpl: deps.fetchImpl }), {
      body: TestConnectionBodySchema,
    })
    .post(
      '/scrape',
      async ({ body }) => {
        const fetcher = createTextFetcher(deps.db, { offline });
        return scrapeArticle(body.url, fetcher, { refresh: Boolean(body.refresh) });
      },
      { body: ScrapeBodySchema },
    )
    .get('/reports', () => ({ reports: listReports(deps.db, 30) }))
    .get(
      '/reports/:id',
      ({ params, set }) => {
        const record = getReport(deps.db, params.id);
        if (!record) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { report: record };
      },
      { params: ReportIdParamsSchema },
    )
    .delete(
      '/reports/:id',
      ({ params, set }) => {
        const deleted = deleteReport(deps.db, params.id);
        if (!deleted) {
          set.status = 404;
          return { error: 'Report not found.', code: 'not_found' };
        }
        return { deleted: true, id: params.id };
      },
      { params: ReportIdParamsSchema },
    )
    .delete('/reports', () => ({ deleted: clearReports(deps.db) }))
    .post(
      '/analyze',
      async ({ body, set }) => {
        try {
          const report = await analyzeIdea(runtime, {
            brief: body.brief,
            settings: sanitizeSettings(body.settings),
            refresh: Boolean(body.refresh),
          });
          saveReport(deps.db, report);
          return { report };
        } catch (error) {
          if (error instanceof InputError) {
            set.status = 400;
            return { error: error.message, code: error.code };
          }
          throw error;
        }
      },
      { body: AnalyzeBodySchema },
    )
    .post(
      '/analyze/stream',
      ({ body, request }) => {
        const origin = request.headers.get('origin');
        const cORS = corsHeaders(origin);
        const encoder = new TextEncoder();
        let closed = false;
        let heartbeat: ReturnType<typeof setInterval> | null = null;

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (payload: unknown) => {
              if (closed) return;
              try {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
              } catch {
                closed = true;
              }
            };
            const finish = () => {
              if (closed) return;
              closed = true;
              if (heartbeat) clearInterval(heartbeat);
              try {
                controller.close();
              } catch {
                // already closed
              }
            };
            heartbeat = setInterval(() => {
              if (closed) return;
              try {
                controller.enqueue(encoder.encode(': ping\n\n'));
              } catch {
                closed = true;
              }
            }, 15_000);
            request.signal.addEventListener('abort', () => {
              closed = true;
              if (heartbeat) clearInterval(heartbeat);
            });

            try {
              const report = await analyzeIdea(runtime, {
                brief: body.brief,
                settings: sanitizeSettings(body.settings),
                refresh: Boolean(body.refresh),
                onProgress: (event: ProgressEvent) => send({ type: 'progress', ...event }),
              });
              saveReport(deps.db, report);
              send({ type: 'report', report });
            } catch (error) {
              const code = error instanceof InputError ? error.code : 'analysis_failed';
              send({ type: 'error', message: error instanceof Error ? error.message : 'Unexpected analysis error.', code });
            } finally {
              finish();
            }
          },
          cancel() {
            closed = true;
            if (heartbeat) clearInterval(heartbeat);
          },
        });

        return new Response(stream, {
          status: 200,
          headers: {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-cache, no-transform',
            connection: 'keep-alive',
            'x-accel-buffering': 'no',
            ...cORS,
          },
        });
      },
      { body: AnalyzeBodySchema },
    );

  return app;
}

export type PasarPilotApp = ReturnType<typeof createApp>;
export { CATEGORIES };
