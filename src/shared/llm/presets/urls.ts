import type { LlmSettings, ProviderPreset } from '~/shared/types';

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const base = normalizeBaseUrl(baseUrl);
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
}

export function buildAnthropicUrl(baseUrl: string): string {
  const base = normalizeBaseUrl(baseUrl || 'https://api.anthropic.com');
  if (base.endsWith('/messages')) return base;
  if (base.endsWith('/v1')) return `${base}/messages`;
  return `${base}/v1/messages`;
}

export function buildGeminiUrl(baseUrl: string, model: string): string {
  const base = normalizeBaseUrl(baseUrl || 'https://generativelanguage.googleapis.com');
  const encoded = encodeURIComponent(model.replace(/^models\//, ''));
  if (base.endsWith('/v1beta') || base.endsWith('/v1')) return `${base}/models/${encoded}:generateContent`;
  return `${base}/v1beta/models/${encoded}:generateContent`;
}

export function defaultSettingsFor(preset: ProviderPreset): LlmSettings {
  return { provider: preset.id, apiKey: '', model: preset.defaultModel, baseUrl: preset.baseUrl };
}
