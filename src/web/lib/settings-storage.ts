import type { LlmSettings } from '~/shared/types';

export interface StoredSettings {
  provider: string;
  model: string;
  baseUrl: string;
  apiKey: string;
  rememberKey: boolean;
}

const KEY = 'pasarpilot.settings.v1';
const SESSION_KEY = 'pasarpilot.session-key.v1';

export const DEFAULT_SETTINGS: StoredSettings = {
  provider: 'auto',
  model: '',
  baseUrl: '',
  apiKey: '',
  rememberKey: true,
};

export function loadStoredSettings(): StoredSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  let parsed: Partial<StoredSettings> = {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) parsed = JSON.parse(raw) as Partial<StoredSettings>;
  } catch {
    parsed = {};
  }
  const rememberKey = parsed.rememberKey !== false;
  let apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
  if (!rememberKey) {
    try {
      apiKey = window.sessionStorage.getItem(SESSION_KEY) ?? '';
    } catch {
      apiKey = '';
    }
  }
  return {
    provider: typeof parsed.provider === 'string' && parsed.provider ? parsed.provider : 'auto',
    model: typeof parsed.model === 'string' ? parsed.model : '',
    baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : '',
    apiKey,
    rememberKey,
  };
}

export function persistSettings(settings: StoredSettings): void {
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ ...settings, apiKey: settings.rememberKey ? settings.apiKey : '' }),
    );
    if (!settings.rememberKey && settings.apiKey) window.sessionStorage.setItem(SESSION_KEY, settings.apiKey);
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be blocked (private mode); settings still work for the current session.
  }
}

export function toRequestSettings(settings: StoredSettings): LlmSettings {
  return {
    provider: settings.provider || 'auto',
    ...(settings.apiKey ? { apiKey: settings.apiKey } : {}),
    ...(settings.model ? { model: settings.model } : {}),
    ...(settings.baseUrl ? { baseUrl: settings.baseUrl } : {}),
  };
}
