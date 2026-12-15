import { create } from 'zustand';
import type { AnalysisReport, CogsInput, IdeaBrief, ProgressEvent, ProgressStage } from '~/shared/types';
import { fetchReport, streamAnalysis } from '~/web/api/client';
import { computeAiModeInfo } from '~/web/lib/mode';
import { toRequestSettings } from '~/web/lib/settings-storage';
import { useAppStore } from '~/web/store/appStore';
import { useReportsStore } from '~/web/store/reportsStore';
import { useSettingsStore } from '~/web/store/settingsStore';

export interface ProgressStep {
  id: ProgressStage;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'done' | 'error';
  detail?: string;
}

export function createSteps(): ProgressStep[] {
  return [
    { id: 'signals', title: 'Collecting research signals', description: 'News, Google Trends, credible sources, and OpenStreetMap POIs', status: 'pending' },
    { id: 'location', title: 'Scoring 30 Bandung districts', description: 'BPS 2024 population, buyer segments, competition, rent, and access', status: 'pending' },
    { id: 'ai', title: 'Writing the opportunity analysis', description: 'Trends, target buyers, positioning, and action plan', status: 'pending' },
    { id: 'calc', title: 'Calculating COGS, pricing & margin', description: 'Cost calculator, break-even, and three profit scenarios', status: 'pending' },
    { id: 'finalize', title: 'Polishing the report', description: 'Opportunity score and final recommendations', status: 'pending' },
  ];
}

function applyProgress(steps: ProgressStep[], event: ProgressEvent): ProgressStep[] {
  const order = steps.map((step) => step.id);
  const eventIndex = order.indexOf(event.stage);
  return steps.map((step, index) => {
    if (step.id === event.stage) {
      return { ...step, status: event.status === 'error' ? 'error' : event.status, ...(event.detail ? { detail: event.detail } : {}) };
    }
    if (event.status === 'active' && index < eventIndex && step.status !== 'done') return { ...step, status: 'done' };
    return step;
  });
}

let activeController: AbortController | null = null;
let loadSequence = 0;

interface AnalysisState {
  report: AnalysisReport | null;
  reportLoading: boolean;
  reportError: string | null;
  analyzing: boolean;
  steps: ProgressStep[];
  expectedMode: string;
  loadingIdea: string;
  lastBrief: IdeaBrief | null;
  retrying: boolean;
  cogsInput: CogsInput | null;
  isEdited: boolean;
  analyze: (brief: IdeaBrief, refresh?: boolean) => Promise<AnalysisReport | null>;
  cancel: () => void;
  retryWithAI: () => Promise<AnalysisReport | null>;
  loadReport: (id: string) => Promise<void>;
  setCogsInput: (input: CogsInput) => void;
  resetCogs: () => void;
}

export const useAnalysisStore = create<AnalysisState>((set, get) => ({
  report: null,
  reportLoading: false,
  reportError: null,
  analyzing: false,
  steps: createSteps(),
  expectedMode: 'Local engine',
  loadingIdea: '',
  lastBrief: null,
  retrying: false,
  cogsInput: null,
  isEdited: false,

  analyze: async (brief, refresh = false) => {
    if (get().analyzing) return null;
    const { config } = useAppStore.getState();
    const { settings } = useSettingsStore.getState();
    const expectedMode = config ? computeAiModeInfo(config, settings).expectedMode : 'Local engine';
    const controller = new AbortController();
    activeController = controller;
    set({
      analyzing: true,
      loadingIdea: brief.idea,
      lastBrief: brief,
      steps: createSteps(),
      expectedMode,
    });

    const box: { report: AnalysisReport | null } = { report: null };
    try {
      await streamAnalysis(
        { brief, settings: toRequestSettings(settings), refresh },
        {
          onProgress: (event) => set((state) => ({ steps: applyProgress(state.steps, event) })),
          onReport: (report) => {
            box.report = report;
            set((state) => ({
              report,
              cogsInput: report.cogs.input,
              isEdited: false,
              analyzing: false,
              steps: state.steps.map((step) => ({ ...step, status: 'done' as const })),
            }));
            void useReportsStore.getState().fetchAll();
          },
        },
        controller.signal,
      );
      return box.report;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
      const message = error instanceof Error ? error.message : 'Analysis failed. Please try again.';
      set({ analyzing: false });
      useAppStore.getState().notify(message, 'error');
      return null;
    } finally {
      if (activeController === controller) activeController = null;
    }
  },

  cancel: () => {
    activeController?.abort();
    activeController = null;
    set({ analyzing: false });
    useAppStore.getState().notify('Analysis cancelled. Your idea is still in the form.', 'info');
  },

  retryWithAI: async () => {
    const current = get().report;
    if (!current || get().retrying) return null;
    const { settings } = useSettingsStore.getState();
    set({ retrying: true });
    const box: { report: AnalysisReport | null } = { report: null };
    try {
      await streamAnalysis(
        { brief: current.brief, settings: toRequestSettings(settings), refresh: false },
        { onReport: (report) => { box.report = report; } },
      );
      if (box.report) {
        const next = box.report;
        set({ report: next, cogsInput: next.cogs.input, isEdited: false, retrying: false });
        void useReportsStore.getState().fetchAll();
        useAppStore.getState().notify(
          next.ai.status === 'ai' ? 'AI analysis updated.' : 'Report refreshed, but AI is still unavailable.',
          next.ai.status === 'ai' ? 'success' : 'info',
        );
        return next;
      }
      set({ retrying: false });
      useAppStore.getState().notify('No new report was received.', 'error');
      return null;
    } catch (error) {
      set({ retrying: false });
      useAppStore.getState().notify(error instanceof Error ? error.message : 'Failed to retry with AI.', 'error');
      return null;
    }
  },

  loadReport: async (id) => {
    const existing = get().report;
    if (existing?.id === id) {
      set({ reportError: null });
      return;
    }
    const sequence = ++loadSequence;
    set({ report: null, reportLoading: true, reportError: null, cogsInput: null, isEdited: false });
    try {
      const { report: record } = await fetchReport(id);
      if (sequence !== loadSequence) return;
      set({ report: record.report, cogsInput: record.report.cogs.input, isEdited: false, reportLoading: false });
    } catch (error) {
      if (sequence !== loadSequence) return;
      set({
        reportLoading: false,
        reportError: error instanceof Error ? error.message : 'Report not found.',
      });
    }
  },

  setCogsInput: (input) => set({ cogsInput: input, isEdited: true }),
  resetCogs: () => {
    const report = get().report;
    if (report) set({ cogsInput: report.cogs.input, isEdited: false });
  },
}));
