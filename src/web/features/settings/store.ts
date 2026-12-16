import { create } from 'zustand';
import { loadStoredSettings, persistSettings, type StoredSettings } from '~/web/features/settings/storage';
import { useUiStore } from '~/web/store/uiStore';

interface SettingsState {
  settings: StoredSettings;
  drawerOpen: boolean;
  save: (next: StoredSettings) => void;
  setDrawerOpen: (open: boolean) => void;
}

/** Client-only AI settings + drawer state, persisted in browser storage. */
export const useSettingsStore = create<SettingsState>((set) => ({
  settings: loadStoredSettings(),
  drawerOpen: false,
  save: (next) => {
    const cleaned: StoredSettings = {
      ...next,
      apiKey: next.apiKey.trim(),
      model: next.model.trim(),
      baseUrl: next.baseUrl.trim(),
    };
    persistSettings(cleaned);
    set({ settings: cleaned });
    useUiStore.getState().notify('AI settings saved.', 'success');
  },
  setDrawerOpen: (open) => set({ drawerOpen: open }),
}));
