import { Elysia } from 'elysia';
import type { ResolvedAppDeps } from '~/server/app';
import { InputError } from '~/shared/analysis/brief';
import { saveReport } from '~/server/db';
import { AnalyzeBodySchema } from '~/server/schemas';
import { analyzeIdea } from '~/server/services/analysis';
import { sanitizeSettings } from '~/server/services/settings';
import { createSseResponse } from '~/server/http/sse';

export function createAnalyzeRoutes(deps: ResolvedAppDeps) {
  const runtime = { db: deps.db, env: deps.env, fetchImpl: deps.fetchImpl, offline: deps.offline };

  const runAnalysis = async (body: {
    brief: Parameters<typeof analyzeIdea>[1]['brief'];
    settings?: Parameters<typeof sanitizeSettings>[0];
    refresh?: boolean;
    onProgress?: Parameters<typeof analyzeIdea>[1]['onProgress'];
  }) => {
    const report = await analyzeIdea(runtime, {
      brief: body.brief,
      settings: sanitizeSettings(body.settings),
      refresh: Boolean(body.refresh),
      onProgress: body.onProgress,
    });
    saveReport(deps.db, report);
    return report;
  };

  return new Elysia({ name: 'analyze' })
    .post('/analyze', ({ body }) => runAnalysis(body).then((report) => ({ report })), { body: AnalyzeBodySchema })
    .post(
      '/analyze/stream',
      ({ body, request }) =>
        createSseResponse(request, async (send) => {
          try {
            const report = await runAnalysis({
              ...body,
              onProgress: (event) => send({ type: 'progress', ...event }),
            });
            send({ type: 'report', report });
          } catch (error) {
            const code = error instanceof InputError ? error.code : 'analysis_failed';
            send({
              type: 'error',
              message: error instanceof Error ? error.message : 'Unexpected analysis error.',
              code,
            });
          }
        }),
      { body: AnalyzeBodySchema },
    );
}
