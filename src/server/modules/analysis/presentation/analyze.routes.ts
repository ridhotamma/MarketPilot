import { Elysia } from 'elysia';
import { sanitizeSettings } from '~/server/modules/ai';
import { createSseResponse } from '~/server/kernel/http';
import type { ReportService } from '~/server/modules/reports';
import type { AnalysisService } from '~/server/modules/analysis/application/analysis.service';
import type { AnalyzeInput } from '~/server/modules/analysis/application/types';
import { InputError } from '~/server/modules/analysis/domain/brief';
import { AnalyzeBodySchema } from '~/server/modules/analysis/presentation/analyze.schema';

export interface AnalysisRouteDeps {
  analysis: AnalysisService;
  reports: ReportService;
}

/** Analysis HTTP boundary: JSON and streaming SSE use cases. */
export function createAnalysisRoutes({ analysis, reports }: AnalysisRouteDeps) {
  const analyzeAndSave = async (body: {
    brief: unknown;
    settings?: Parameters<typeof sanitizeSettings>[0];
    refresh?: boolean;
    onProgress?: AnalyzeInput['onProgress'];
  }) => {
    const report = await analysis.execute({
      brief: body.brief,
      settings: sanitizeSettings(body.settings),
      refresh: Boolean(body.refresh),
      onProgress: body.onProgress,
    });
    reports.save(report);
    return report;
  };

  return new Elysia({ name: 'analysis' })
    .post('/analyze', ({ body }) => analyzeAndSave(body).then((report) => ({ report })), {
      body: AnalyzeBodySchema,
    })
    .post(
      '/analyze/stream',
      ({ body, request }) =>
        createSseResponse(request, async (send) => {
          try {
            const report = await analyzeAndSave({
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
