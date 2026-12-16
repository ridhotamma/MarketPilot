import type { IdeaBrief, LlmSettings, ProgressEvent, ResearchBundle } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';

export type Env = Record<string, string | undefined>;

/** Port: analysis depends only on the research context's public run use case. */
export interface ResearchRunner {
  run(brief: IdeaBrief, template: BusinessTemplate, options?: { refresh?: boolean; offline?: boolean }): Promise<ResearchBundle>;
}

export interface AnalysisDependencies {
  research: ResearchRunner;
  env?: Env;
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
