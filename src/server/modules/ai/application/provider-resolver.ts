import type { LlmSettings, ProviderPreset } from '~/shared/types';
import {
  AUTO_ENV_ORDER,
  PROVIDER_PRESETS,
  getPreset,
  getModelEnvKey,
  normalizeBaseUrl,
} from '~/server/modules/ai/domain/provider-catalog';
import { LlmError } from '~/server/modules/ai/domain/errors';
import type { ResolvedProvider } from '~/server/modules/ai/domain/types';

export type Env = Record<string, string | undefined>;

function readEnv(env: Env, names: string[]): string | undefined {
  for (const name of names) {
    const value = env[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

function envBaseUrlFor(preset: ProviderPreset, env: Env): string | undefined {
  if (preset.id === 'ollama') return readEnv(env, ['OLLAMA_BASE_URL']);
  if (preset.id === 'lmstudio') return readEnv(env, ['LMSTUDIO_BASE_URL']);
  if (preset.id === 'custom') return readEnv(env, ['CUSTOM_BASE_URL']);
  return undefined;
}

function envModelFor(preset: ProviderPreset, env: Env): string | undefined {
  if (preset.id === 'ollama') return readEnv(env, ['OLLAMA_MODEL', getModelEnvKey(preset.id)]);
  if (preset.id === 'lmstudio') return readEnv(env, ['LMSTUDIO_MODEL', getModelEnvKey(preset.id)]);
  if (preset.id === 'custom') return readEnv(env, ['CUSTOM_MODEL', getModelEnvKey(preset.id)]);
  return readEnv(env, [getModelEnvKey(preset.id)]);
}

/** Which presets have server-side env configuration. Never exposes key values. */
export function getEnvStatus(env: Env = process.env): { configured: Record<string, boolean>; autoProviderId: string | null } {
  const configured: Record<string, boolean> = {};
  for (const preset of PROVIDER_PRESETS) {
    if (preset.id === 'ollama' || preset.id === 'lmstudio' || preset.id === 'custom') {
      configured[preset.id] = Boolean(envBaseUrlFor(preset, env));
    } else {
      configured[preset.id] = Boolean(readEnv(env, preset.envKeys));
    }
  }
  const autoProviderId = AUTO_ENV_ORDER.find((id) => Boolean(readEnv(env, getPreset(id)?.envKeys ?? []))) ?? null;
  return { configured, autoProviderId };
}

/**
 * Resolve request settings, falling back to server env.
 * Returns null only for provider="auto" when no env key exists (local mode).
 * Explicitly selected providers throw a helpful LlmError instead.
 */
export function resolveProvider(settings?: LlmSettings | null, env: Env = process.env): ResolvedProvider | null {
  const requested = settings?.provider?.trim() || 'auto';

  if (requested === 'auto') {
    for (const id of AUTO_ENV_ORDER) {
      const preset = getPreset(id);
      if (!preset) continue;
      const envKey = readEnv(env, preset.envKeys);
      if (!envKey) continue;
      return {
        preset,
        apiKey: envKey,
        model: envModelFor(preset, env) || preset.defaultModel,
        baseUrl: preset.baseUrl,
        source: 'env',
      };
    }
    return null;
  }

  const preset = getPreset(requested);
  if (!preset) throw new LlmError('config', `Unknown provider "${requested}". Choose a provider in AI Settings.`);

  const requestKey = settings?.apiKey?.trim() ?? '';
  const envKey = readEnv(env, preset.envKeys) ?? '';
  const apiKey = requestKey || envKey;
  if (preset.requiresKey && !apiKey) {
    throw new LlmError(
      'no_key',
      `No API key for ${preset.name}. Add one in AI Settings or set ${preset.envKeys[0]} in the server .env file.`,
      { providerId: preset.id },
    );
  }

  const baseUrl = normalizeBaseUrl(settings?.baseUrl?.trim() || envBaseUrlFor(preset, env) || preset.baseUrl);
  const model = (settings?.model?.trim() || envModelFor(preset, env) || preset.defaultModel).trim();
  if (!baseUrl) throw new LlmError('config', `Base URL for ${preset.name} is empty.`, { providerId: preset.id });
  if (!model) throw new LlmError('config', `Model name for ${preset.name} is empty.`, { providerId: preset.id });

  return { preset, apiKey, model, baseUrl, source: requestKey ? 'request' : apiKey ? 'env' : 'local' };
}
