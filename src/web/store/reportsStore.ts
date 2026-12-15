import { create } from 'zustand';
import type { ReportSummary } from '~/shared/types';
import { clearReports, deleteReport, fetchReports } from '~/web/api/client';
import { useAppStore } from '~/web/store/appStore';

interface ReportsState {
  reports: ReportSummary[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchAll: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

export const useReportsStore = create<ReportsState>((set, get) => ({
  reports: [],
  loading: false,
  loaded: false,
  error: null,
  fetchAll: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const { reports } = await fetchReports();
      set({ reports, loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        loaded: true,
        error: error instanceof Error ? error.message : 'Failed to load saved reports.',
      });
    }
  },
  remove: async (id) => {
    try {
      await deleteReport(id);
      set((state) => ({ reports: state.reports.filter((report) => report.id !== id) }));
      useAppStore.getState().notify('Report deleted.', 'info');
    } catch (error) {
      useAppStore.getState().notify(error instanceof Error ? error.message : 'Failed to delete report.', 'error');
    }
  },
  clearAll: async () => {
    try {
      await clearReports();
      set({ reports: [] });
      useAppStore.getState().notify('All saved reports were cleared.', 'info');
    } catch (error) {
      useAppStore.getState().notify(error instanceof Error ? error.message : 'Failed to clear reports.', 'error');
    }
  },
}));
