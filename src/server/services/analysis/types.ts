import type { LlmSettings, ProgressEvent } from '~/shared/types';
import type { Db } from '~/server/db';

export interface AnalysisRuntime {
  db: Db;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  offline?: boolean;
}

export interface AnalyzeInput {
  brief: unknown;
  settings?: LlmSettings | null;
  refresh?: boolean;
  offline?: boolean;
  onProgress?: (event: ProgressEvent) => void | Promise<void>;
}
