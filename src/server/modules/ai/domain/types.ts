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
  /** Requests reasoning models to spend less/no hidden reasoning (e.g. OpenAI-compatible `reasoning_effort`). */
  reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
}

export interface RequestOptions extends GenerateOptions {
  dropTemperature?: boolean;
  dropJsonMode?: boolean;
  dropReasoningEffort?: boolean;
  useMaxCompletionTokens?: boolean;
  /** Stable identifier for providers that route/cache by session (e.g. OpenCode Go). */
  sessionId?: string;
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
