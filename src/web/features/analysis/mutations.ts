import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AnalysisReport, AppConfig, IdeaBrief } from '~/shared/types';
import { configKeys } from '~/web/features/config/queries';
import { reportKeys } from '~/web/features/reports/queries';
import { useSettingsStore } from '~/web/features/settings/store';
import { toRequestSettings } from '~/web/features/settings/storage';
import { computeAiModeInfo } from '~/web/features/settings/mode';
import { useUiStore } from '~/web/store/uiStore';
import { streamAnalyze } from '~/web/features/analysis/api';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';

export interface AnalyzeVariables {
  brief: IdeaBrief;
  refresh?: boolean;
}

/** Runs a streaming analysis, tracks progress in the session store, and seeds the report cache. */
export function useAnalyzeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ brief, refresh }: AnalyzeVariables) => {
      const settings = useSettingsStore.getState().settings;
      const config = queryClient.getQueryData<AppConfig>(configKeys.all);
      const expectedMode = config ? computeAiModeInfo(config, settings).expectedMode : 'Local engine';
      const controller = new AbortController();
      useAnalysisSessionStore.getState().begin({ idea: brief.idea, expectedMode, brief, controller });
      try {
        const report = await streamAnalyze(
          { brief, settings: toRequestSettings(settings), refresh },
          { onProgress: (event) => useAnalysisSessionStore.getState().applyProgress(event) },
          controller.signal,
        );
        queryClient.setQueryData(reportKeys.detail(report.id), report);
        void queryClient.invalidateQueries({ queryKey: reportKeys.list() });
        return report;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        useAnalysisSessionStore.getState().fail();
        useUiStore.getState().notify(error instanceof Error ? error.message : 'Analysis failed. Please try again.', 'error');
        throw error;
      }
    },
  });
}

/** Re-runs the current report's brief with current AI settings and caches the refreshed report. */
export function useRetryReportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (report: AnalysisReport) => {
      const settings = useSettingsStore.getState().settings;
      try {
        const next = await streamAnalyze({ brief: report.brief, settings: toRequestSettings(settings), refresh: false });
        queryClient.setQueryData(reportKeys.detail(next.id), next);
        void queryClient.invalidateQueries({ queryKey: reportKeys.list() });
        useUiStore
          .getState()
          .notify(
            next.ai.status === 'ai' ? 'AI analysis updated.' : 'Report refreshed, but AI is still unavailable.',
            next.ai.status === 'ai' ? 'success' : 'info',
          );
        return next;
      } catch (error) {
        useUiStore.getState().notify(error instanceof Error ? error.message : 'Failed to retry with AI.', 'error');
        throw error;
      }
    },
  });
}
