import type { LlmSettings } from '~/shared/types';

/** Trim browser-supplied AI settings and drop empty fields. Never logs secrets. */
export function sanitizeSettings(raw: Partial<LlmSettings> | null | undefined): LlmSettings | null {
  if (!raw) return null;
  const trim = (value?: string) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const provider = trim(raw.provider) ?? 'auto';
  const apiKey = trim(raw.apiKey);
  const model = trim(raw.model);
  const baseUrl = trim(raw.baseUrl);
  return {
    provider,
    ...(apiKey ? { apiKey } : {}),
    ...(model ? { model } : {}),
    ...(baseUrl ? { baseUrl } : {}),
  };
}
