import type { AnalysisReport, AppConfig, IdeaBrief, LlmSettings, ProgressEvent, ReportRecord, ReportSummary, TestConnectionResult } from '~/shared/types';

export class ApiError extends Error {
  readonly code?: string;
  readonly status?: number;
  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  let message = `Request failed (HTTP ${response.status}).`;
  let code: string | undefined;
  try {
    const body = (await response.json()) as { error?: string; code?: string; details?: { message?: string }[] };
    if (body.error) message = body.error;
    if (body.code) code = body.code;
    if (Array.isArray(body.details) && body.details.length > 0) {
      const details = body.details
        .slice(0, 3)
        .map((item) => item.message)
        .filter(Boolean);
      if (details.length > 0) message = `${message} ${details.join('; ')}`;
    }
  } catch {
    // Non-JSON error body.
  }
  return new ApiError(message, { code, status: response.status });
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the PasarPilot server. Make sure the app is running, then reload.', { code: 'network' });
  }
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as T;
}

export function fetchConfig(signal?: AbortSignal): Promise<AppConfig> {
  return requestJson<AppConfig>('/api/config', { signal });
}

export function fetchReports(): Promise<{ reports: ReportSummary[] }> {
  return requestJson<{ reports: ReportSummary[] }>('/api/reports');
}

export function fetchReport(id: string): Promise<{ report: ReportRecord }> {
  return requestJson<{ report: ReportRecord }>(`/api/reports/${encodeURIComponent(id)}`);
}

export function deleteReport(id: string): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(`/api/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function clearReports(): Promise<{ deleted: number }> {
  return requestJson<{ deleted: number }>('/api/reports', { method: 'DELETE' });
}

export function testAiConnection(settings: LlmSettings | null, signal?: AbortSignal): Promise<TestConnectionResult> {
  return requestJson<TestConnectionResult>('/api/ai/test', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ settings }),
    signal,
  });
}

export interface AnalyzeStreamInput {
  brief: IdeaBrief;
  settings: LlmSettings | null;
  refresh?: boolean;
}

export interface AnalyzeStreamHandlers {
  onProgress?: (event: ProgressEvent) => void;
  onReport: (report: AnalysisReport) => void;
}

/** POST /api/analyze/stream and consume Server-Sent Events with fetch + ReadableStream. */
export async function streamAnalysis(input: AnalyzeStreamInput, handlers: AnalyzeStreamHandlers, signal?: AbortSignal): Promise<void> {
  let response: Response;
  try {
    response = await fetch('/api/analyze/stream', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
      body: JSON.stringify(input),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the PasarPilot server. Check that the server is still running.', { code: 'network' });
  }
  if (!response.ok) throw await parseError(response);
  if (!response.body) throw new ApiError('This browser does not support streaming responses.', { code: 'stream_unsupported' });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let streamError: string | null = null;

  const handleChunk = (chunk: string) => {
    const dataLines = chunk
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());
    if (dataLines.length === 0) return;
    let payload: any;
    try {
      payload = JSON.parse(dataLines.join('\n'));
    } catch {
      return;
    }
    if (payload?.type === 'progress') {
      handlers.onProgress?.({ stage: payload.stage, status: payload.status, detail: payload.detail });
    } else if (payload?.type === 'report' && payload.report) {
      handlers.onReport(payload.report as AnalysisReport);
    } else if (payload?.type === 'error') {
      streamError = payload.message || 'Analysis failed on the server.';
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
      buffer = buffer.replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        handleChunk(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');
      }
      if (done) break;
      if (streamError) break;
    }
    if (buffer.trim()) handleChunk(buffer);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('The connection to the server was interrupted during analysis. Please try again.', { code: 'stream_interrupted' });
  }

  if (streamError) throw new ApiError(streamError, { code: 'analysis_failed' });
}
