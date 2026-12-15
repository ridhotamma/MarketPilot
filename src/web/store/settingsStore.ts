import { create } from 'zustand';
import {
  loadStoredSettings,
  persistSettings,
  type StoredSettings,
} from '~/web/lib/settings-storage';
import { useAppStore } from '~/web/store/appStore';

interface SettingsState {
  settings: StoredSettings;
  drawerOpen: boolean;
  hydrate: () => void;
  save: (next: StoredSettings) => void;
  setDrawerOpen: (open: boolean) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: loadStoredSettings(),
  drawerOpen: false,
  hydrate: () => set({ settings: loadStoredSettings() }),
  save: (next) => {
    const cleaned: StoredSettings = {
      ...next,
      apiKey: next.apiKey.trim(),
      model: next.model.trim(),
      baseUrl: next.baseUrl.trim(),
    };
    persistSettings(cleaned);
    set({ settings: cleaned });
    useAppStore.getState().notify('AI settings saved.', 'success');
  },
  setDrawerOpen: (open) => set({ drawerOpen: open }),
}));
