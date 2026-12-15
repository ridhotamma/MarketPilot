/** AI provider presets, settings, and connection test results. */

export type ProviderProtocol = 'openai' | 'anthropic' | 'gemini';

export interface ProviderPreset {
  id: string;
  name: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  envKeys: string[];
  requiresKey: boolean;
  local?: boolean;
  description: string;
  keyUrl?: string;
}

export interface LlmSettings {
  provider: string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export type LlmErrorCode =
  'no_key' | 'auth' | 'rate_limit' | 'quota' | 'not_found' | 'network' | 'timeout' | 'bad_response' | 'config' | 'validation';

export interface TestConnectionResult {
  ok: boolean;
  providerId?: string;
  providerName?: string;
  model?: string;
  latencyMs?: number;
  error?: string;
  code?: LlmErrorCode;
}

/* -------------------------------------------------------------------------- */
