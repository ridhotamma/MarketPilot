import { create } from 'zustand';

export type ToastSeverity = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: number;
  message: string;
  severity: ToastSeverity;
}

interface UiState {
  toast: ToastMessage | null;
  notify: (message: string, severity?: ToastSeverity) => void;
  dismissToast: () => void;
}

/** Client-only UI state: transient toast notifications. */
export const useUiStore = create<UiState>((set) => ({
  toast: null,
  notify: (message, severity = 'info') => set({ toast: { id: Date.now(), message, severity } }),
  dismissToast: () => set({ toast: null }),
}));
