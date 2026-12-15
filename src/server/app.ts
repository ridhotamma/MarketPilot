import { Elysia } from 'elysia';
import { InputError } from '~/shared/analysis/brief';
import type { Db } from '~/server/db';
import { corsHeaders, isLocalOrigin } from '~/server/http/origin';
import { validationDetails } from '~/server/http/errors';
import { createHealthRoutes } from '~/server/routes/health.route';
import { createConfigRoutes } from '~/server/routes/config.route';
import { createToolsRoutes } from '~/server/routes/tools.route';
import { createReportsRoutes } from '~/server/routes/reports.route';
import { createAnalyzeRoutes } from '~/server/routes/analyze.route';

export interface AppDeps {
  db: Db;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  offline?: boolean;
}

export interface ResolvedAppDeps extends AppDeps {
  env: Record<string, string | undefined>;
  offline: boolean;
}

/**
 * Creates the Elysia API application (prefix /api). Exported as a factory so tests
 * can inject an in-memory SQLite database, environment, offline flag, and fetch mock.
 */
export function createApp(deps: AppDeps) {
  const env = deps.env ?? process.env;
  const offline = deps.offline ?? env.PASARPILOT_OFFLINE === '1';
  const resolved: ResolvedAppDeps = { ...deps, env, offline };

  return new Elysia({ prefix: '/api' })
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
    .use(createHealthRoutes())
    .use(createConfigRoutes(resolved))
    .use(createToolsRoutes(resolved))
    .use(createReportsRoutes(deps.db))
    .use(createAnalyzeRoutes(resolved));
}

export type PasarPilotApp = ReturnType<typeof createApp>;
