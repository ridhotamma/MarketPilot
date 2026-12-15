import { create } from 'zustand';
import type { AppConfig } from '~/shared/types';
import { fetchConfig } from '~/web/api/client';

export type ToastSeverity = 'success' | 'info' | 'warning' | 'error';

interface ToastMessage {
  id: number;
  message: string;
  severity: ToastSeverity;
}

interface AppState {
  config: AppConfig | null;
  configLoading: boolean;
  configError: string | null;
  toast: ToastMessage | null;
  loadConfig: () => Promise<void>;
  notify: (message: string, severity?: ToastSeverity) => void;
  dismissToast: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  config: null,
  configLoading: true,
  configError: null,
  toast: null,
  loadConfig: async () => {
    set({ configLoading: true, configError: null });
    try {
      const config = await fetchConfig();
      set({ config, configLoading: false });
    } catch (error) {
      set({
        configLoading: false,
        configError: error instanceof Error ? error.message : 'Failed to load PasarPilot configuration.',
      });
    }
  },
  notify: (message, severity = 'info') => set({ toast: { id: Date.now(), message, severity } }),
  dismissToast: () => set({ toast: null }),
}));
