import type { ProviderPreset } from '~/shared/types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ResolvedProvider {
  preset: ProviderPreset;
  apiKey: string;
  model: string;
  baseUrl: string;
  source: 'request' | 'env' | 'local';
}

export interface GenerateOptions {
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  json?: boolean;
}

export interface RequestOptions extends GenerateOptions {
  dropTemperature?: boolean;
  dropJsonMode?: boolean;
  useMaxCompletionTokens?: boolean;
}

export interface BuiltRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export interface GenerateResult {
  text: string;
  model: string;
  providerId: string;
  providerName: string;
  latencyMs: number;
}
