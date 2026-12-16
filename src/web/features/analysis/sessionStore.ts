import { create } from 'zustand';
import type { AnalysisReport, IdeaBrief, ProgressEvent, ProgressStage } from '~/shared/types';
import { useUiStore } from '~/web/store/uiStore';

export interface ProgressStep {
  id: ProgressStage;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'done' | 'error';
  detail?: string;
}

export function createSteps(): ProgressStep[] {
  return [
    {
      id: 'signals',
      title: 'Collecting research signals',
      description: 'News, Google Trends, community sources, and OpenStreetMap',
      status: 'pending',
    },
    {
      id: 'location',
      title: 'Scoring candidate areas',
      description: 'OpenStreetMap activity & access observations, or a neutral baseline',
      status: 'pending',
    },
    {
      id: 'ai',
      title: 'Writing the opportunity analysis',
      description: 'Trends, target buyers, positioning, and action plan',
      status: 'pending',
    },
    {
      id: 'calc',
      title: 'Calculating unit costs, pricing & margin',
      description: 'Cost model calculator, break-even, and three profit scenarios',
      status: 'pending',
    },
    {
      id: 'finalize',
      title: 'Polishing the report',
      description: 'Opportunity score and final recommendations',
      status: 'pending',
    },
  ];
}

function applyProgress(steps: ProgressStep[], event: ProgressEvent): ProgressStep[] {
  const order = steps.map((step) => step.id);
  const eventIndex = order.indexOf(event.stage);
  return steps.map((step, index) => {
    if (step.id === event.stage) {
      return {
        ...step,
        status: event.status === 'error' ? 'error' : event.status,
        ...(event.detail ? { detail: event.detail } : {}),
      };
    }
    if (event.status === 'active' && index < eventIndex && step.status !== 'done') return { ...step, status: 'done' };
    return step;
  });
}

interface AnalysisSessionState {
  analyzing: boolean;
  loadingIdea: string;
  expectedMode: string;
  steps: ProgressStep[];
  lastBrief: IdeaBrief | null;
  lastReportId: string | null;
  controller: AbortController | null;
  begin: (args: { idea: string; expectedMode: string; brief: IdeaBrief; controller: AbortController }) => void;
  applyProgress: (event: ProgressEvent) => void;
  complete: (report: AnalysisReport) => void;
  fail: () => void;
  cancel: () => void;
  clearBrief: () => void;
}

/** Ephemeral client state for an in-flight analysis and the current session's last brief. */
export const useAnalysisSessionStore = create<AnalysisSessionState>((set, get) => ({
  analyzing: false,
  loadingIdea: '',
  expectedMode: 'Local engine',
  steps: createSteps(),
  lastBrief: null,
  lastReportId: null,
  controller: null,

  begin: ({ idea, expectedMode, brief, controller }) =>
    set({
      analyzing: true,
      loadingIdea: idea,
      expectedMode,
      steps: createSteps(),
      lastBrief: brief,
      controller,
    }),

  applyProgress: (event) => set((state) => ({ steps: applyProgress(state.steps, event) })),

  complete: (report) =>
    set((state) => ({
      analyzing: false,
      controller: null,
      lastReportId: report.id,
      steps: state.steps.map((step) => ({ ...step, status: 'done' as const })),
    })),

  fail: () => set({ analyzing: false, controller: null }),

  cancel: () => {
    get().controller?.abort();
    set({ analyzing: false, controller: null });
    useUiStore.getState().notify('Analysis cancelled. Your idea is still in the form.', 'info');
  },

  clearBrief: () => set({ lastBrief: null }),
}));
