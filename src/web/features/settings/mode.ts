import type { AppConfig } from '~/shared/types';
import type { StoredSettings } from '~/web/features/settings/storage';

export interface AiModeInfo {
  pill: { label: string; mode: 'ai' | 'local' | 'fallback'; title: string };
  expectedMode: string;
}

/** Derive the header status pill and the expected analysis mode from config + AI settings. */
export function computeAiModeInfo(config: AppConfig, settings: StoredSettings): AiModeInfo {
  const localFallback: AiModeInfo = {
    pill: {
      label: 'Local engine',
      mode: 'local',
      title: 'No active API key. MarketPilot uses the built-in local analysis engine. Click to configure a provider.',
    },
    expectedMode: 'Local engine (no API key)',
  };

  if (settings.provider === 'auto') {
    const autoId = config.env.autoProviderId;
    const preset = autoId ? config.providers.find((item) => item.id === autoId) : null;
    if (preset) {
      return {
        pill: {
          label: `AI: ${preset.name}`,
          mode: 'ai',
          title: `Auto mode uses the server .env key for ${preset.name}. Click to change provider.`,
        },
        expectedMode: `${preset.name} (server .env key)`,
      };
    }
    return localFallback;
  }

  const preset = config.providers.find((item) => item.id === settings.provider);
  if (!preset) return localFallback;
  const model = settings.model.trim() || preset.defaultModel;
  const baseUrl = settings.baseUrl.trim() || preset.baseUrl;

  if (preset.local) {
    return {
      pill: {
        label: `${preset.name.replace(' (local)', '')} (local)`,
        mode: 'local',
        title: `Local ${preset.name}${model ? ` · ${model}` : ''}. Free, and data stays on your computer.`,
      },
      expectedMode: `${preset.name}${model ? ` · ${model}` : ''}`,
    };
  }

  if (preset.id === 'custom') {
    if (baseUrl && model) {
      return {
        pill: {
          label: `AI: ${model.length > 18 ? `${model.slice(0, 18)}…` : model}`,
          mode: 'ai',
          title: `Custom endpoint: ${baseUrl}`,
        },
        expectedMode: `Custom endpoint · ${model}`,
      };
    }
    return {
      pill: {
        label: 'Custom endpoint incomplete',
        mode: 'fallback',
        title: 'Add a base URL and model name in AI Settings.',
      },
      expectedMode: 'Custom endpoint incomplete (falls back to local engine)',
    };
  }

  const hasKey = Boolean(settings.apiKey.trim()) || Boolean(config.env.configured[preset.id]);
  if (hasKey) {
    return {
      pill: { label: preset.name, mode: 'ai', title: `${preset.name} · ${model}. Click to change model or provider.` },
      expectedMode: `${preset.name} · ${model}`,
    };
  }
  return {
    pill: {
      label: `${preset.name} · key missing`,
      mode: 'fallback',
      title: `No API key for ${preset.name} yet. Analysis will fall back to the local engine until a key is added.`,
    },
    expectedMode: `${preset.name} (missing key → local fallback)`,
  };
}
