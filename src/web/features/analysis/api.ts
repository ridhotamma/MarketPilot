import type { AnalysisReport, IdeaBrief, LlmSettings, ProgressEvent } from '~/shared/types';
import { ApiError } from '~/web/api/http';
import { postEventStream } from '~/web/api/sse';

export interface AnalyzeStreamInput {
  brief: IdeaBrief;
  settings: LlmSettings | null;
  refresh?: boolean;
}

export interface AnalyzeStreamHandlers {
  onProgress?: (event: ProgressEvent) => void;
}

/** POST /api/analyze/stream and resolve with the completed report. */
export async function streamAnalyze(
  input: AnalyzeStreamInput,
  handlers: AnalyzeStreamHandlers = {},
  signal?: AbortSignal,
): Promise<AnalysisReport> {
  const box: { report: AnalysisReport | null; error: string | null } = { report: null, error: null };

  await postEventStream(
    '/api/analyze/stream',
    input,
    (payload: any) => {
      if (payload?.type === 'progress') {
        handlers.onProgress?.({ stage: payload.stage, status: payload.status, detail: payload.detail });
      } else if (payload?.type === 'report' && payload.report) {
        box.report = payload.report as AnalysisReport;
      } else if (payload?.type === 'error') {
        box.error = payload.message || 'Analysis failed on the server.';
      }
    },
    {},
    signal,
  );

  if (box.error) throw new ApiError(box.error, { code: 'analysis_failed' });
  if (!box.report) throw new ApiError('No report was received from the server.', { code: 'empty_stream' });
  return box.report;
}
