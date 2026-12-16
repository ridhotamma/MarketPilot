import { Elysia } from 'elysia';
import type { AppDeps } from '~/server/context';
import { createContainer } from '~/server/container';
import { InputError, createAnalysisRoutes } from '~/server/modules/analysis';
import { createAiRoutes } from '~/server/modules/ai';
import { createPlatformRoutes } from '~/server/modules/platform';
import { createReportsRoutes } from '~/server/modules/reports';
import { createResearchRoutes } from '~/server/modules/research';
import { corsHeaders, isLocalOrigin, validationDetails } from '~/server/kernel/http';

export type { AppDeps } from '~/server/context';

/**
 * Composition root for the modular monolith. Each bounded context contributes
 * its own route plugin; cross-cutting HTTP security and error translation live here.
 */
export function createApp(deps: AppDeps) {
  const container = createContainer(deps);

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
    .use(createPlatformRoutes(container))
    .use(createAiRoutes(container))
    .use(createResearchRoutes(container.research))
    .use(createReportsRoutes(container.reports))
    .use(createAnalysisRoutes({ analysis: container.analysis, reports: container.reports }));
}

export type MarketPilotApp = ReturnType<typeof createApp>;
