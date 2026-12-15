import type { LlmErrorCode, LlmSettings, ProviderPreset, ProviderProtocol, TestConnectionResult } from '~/shared/types';
import {
  AUTO_ENV_ORDER,
  PROVIDER_PRESETS,
  buildAnthropicUrl,
  buildChatCompletionsUrl,
  buildGeminiUrl,
  getPreset,
  getModelEnvKey,
  normalizeBaseUrl,
} from '~/shared/llm/presets';

export class LlmError extends Error {
  readonly code: LlmErrorCode;
  readonly status?: number;
  readonly details?: string;
  readonly providerId?: string;

  constructor(code: LlmErrorCode, message: string, options: { status?: number; details?: string; providerId?: string } = {}) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
    this.status = options.status;
    this.details = options.details;
    this.providerId = options.providerId;
  }
}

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

type Env = Record<string, string | undefined>;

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
      return { preset, apiKey: envKey, model: envModelFor(preset, env) || preset.defaultModel, baseUrl: preset.baseUrl, source: 'env' };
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

/* -------------------------------------------------------------------------- */
/* Request building                                                           */
/* -------------------------------------------------------------------------- */

interface RequestOptions extends GenerateOptions {
  dropTemperature?: boolean;
  dropJsonMode?: boolean;
  useMaxCompletionTokens?: boolean;
}

export interface BuiltRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function splitSystem(messages: ChatMessage[]): { system: string; rest: ChatMessage[] } {
  return {
    system: messages.filter((message) => message.role === 'system').map((message) => message.content).join('\n\n'),
    rest: messages.filter((message) => message.role !== 'system'),
  };
}

export function buildProviderRequest(
  resolved: ResolvedProvider,
  messages: ChatMessage[],
  options: RequestOptions = {},
): BuiltRequest {
  const { preset, apiKey, model, baseUrl } = resolved;
  const temperature = options.temperature ?? 0.3;
  const maxTokens = options.maxTokens ?? 4096;
  const protocol: ProviderProtocol = preset.protocol;

  if (protocol === 'anthropic') {
    const { system, rest } = splitSystem(messages);
    const headers: Record<string, string> = { 'content-type': 'application/json', 'anthropic-version': '2023-06-01' };
    if (apiKey) headers['x-api-key'] = apiKey;
    const body: Record<string, unknown> = {
      model,
      max_tokens: maxTokens,
      messages: rest.map((message) => ({ role: message.role === 'assistant' ? 'assistant' : 'user', content: message.content })),
    };
    if (system) body.system = system;
    if (!options.dropTemperature) body.temperature = temperature;
    return { url: buildAnthropicUrl(baseUrl), headers, body };
  }

  if (protocol === 'gemini') {
    const { system, rest } = splitSystem(messages);
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (apiKey) headers['x-goog-api-key'] = apiKey;
    const generationConfig: Record<string, unknown> = { maxOutputTokens: maxTokens };
    if (!options.dropTemperature) generationConfig.temperature = temperature;
    if (options.json && !options.dropJsonMode) generationConfig.responseMimeType = 'application/json';
    const body: Record<string, unknown> = {
      contents: rest.map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] })),
      generationConfig,
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    return { url: buildGeminiUrl(baseUrl, model), headers, body };
  }

  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (preset.id === 'openrouter') {
    headers['HTTP-Referer'] = 'http://localhost:8787';
    headers['X-Title'] = 'PasarPilot';
  }
  const body: Record<string, unknown> = {
    model,
    messages: messages.map((message) => ({ role: message.role, content: message.content })),
  };
  if (!options.dropTemperature) body.temperature = temperature;
  if (options.useMaxCompletionTokens) body.max_completion_tokens = maxTokens;
  else body.max_tokens = maxTokens;
  if (options.json && !options.dropJsonMode) body.response_format = { type: 'json_object' };
  return { url: buildChatCompletionsUrl(baseUrl), headers, body };
}

/* -------------------------------------------------------------------------- */
/* Response parsing & errors                                                  */
/* -------------------------------------------------------------------------- */

export function providerErrorMessage(text: string): string {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } | string; message?: string; detail?: string };
    if (typeof parsed.error === 'string') return parsed.error;
    if (parsed.error && typeof parsed.error === 'object' && parsed.error.message) return parsed.error.message;
    if (typeof parsed.message === 'string') return parsed.message;
    if (typeof parsed.detail === 'string') return parsed.detail;
  } catch {
    // non-JSON response
  }
  return text.slice(0, 500);
}

export function errorFromResponse(status: number, text: string, retryAfter: string | null, providerId: string): LlmError {
  const details = providerErrorMessage(text).slice(0, 500);
  const lower = details.toLowerCase();

  if (status === 401 || status === 403) {
    return new LlmError('auth', `The provider rejected the API key (${status}). Check the key and its permissions.`, { status, details, providerId });
  }
  if (status === 429) {
    if (/quota|billing|credit|kredit|exceeded your current quota/i.test(lower)) {
      return new LlmError('quota', `Quota or credits for ${providerId} are exhausted or inactive (429). Check billing or try another model.`, { status, details, providerId });
    }
    return new LlmError(
      'rate_limit',
      `Rate limited by the provider (429).${retryAfter ? ` Retry after ${retryAfter} seconds.` : ' Wait a moment and try again.'}`,
      { status, details, providerId },
    );
  }
  if (status === 402 || /insufficient credits|insufficient_quota|credit balance|billing/i.test(lower)) {
    return new LlmError('quota', `Account credits or quota for ${providerId} are insufficient. Top up or choose another provider.`, { status, details, providerId });
  }
  if (status === 404) {
    return new LlmError('not_found', 'Model or endpoint not found (404). Check the model name and base URL in AI Settings.', { status, details, providerId });
  }
  if (status === 400 || status === 422) {
    return new LlmError('bad_response', `The provider rejected the request (${status}). ${details.slice(0, 220)}`, { status, details, providerId });
  }
  return new LlmError('network', `The provider returned status ${status}. ${details.slice(0, 200)}`, { status, details, providerId });
}

interface ParsedCompletion {
  content: string;
  finishReason?: string;
}

export function parseProviderCompletion(protocol: ProviderProtocol, text: string, providerId: string): ParsedCompletion {
  let json: Record<string, any>;
  try {
    json = JSON.parse(text) as Record<string, any>;
  } catch {
    throw new LlmError('bad_response', 'The provider returned a non-JSON response.', { details: text.slice(0, 300), providerId });
  }

  if (protocol === 'anthropic') {
    const blocks = Array.isArray(json.content) ? json.content : [];
    const content = blocks
      .filter((block: any) => block && (block.type === 'text' || typeof block.text === 'string'))
      .map((block: any) => block.text ?? '')
      .join('');
    const finishReason = typeof json.stop_reason === 'string' ? json.stop_reason : undefined;
    if (!content.trim()) {
      throw new LlmError('bad_response', 'The provider returned an empty response.', { details: JSON.stringify(json).slice(0, 300), providerId });
    }
    return { content, finishReason };
  }

  if (protocol === 'gemini') {
    const candidate = Array.isArray(json.candidates) ? json.candidates[0] : undefined;
    if (!candidate) {
      const blockReason = json.promptFeedback?.blockReason;
      throw new LlmError(
        'bad_response',
        blockReason ? `The request was blocked by Gemini safety filters (${blockReason}). Try rephrasing the idea.` : 'Gemini returned no answer candidates.',
        { details: JSON.stringify(json).slice(0, 300), providerId },
      );
    }
    const parts = Array.isArray(candidate.content?.parts) ? candidate.content.parts : [];
    const content = parts
      .filter((part: any) => part && part.thought !== true && typeof part.text === 'string')
      .map((part: any) => part.text)
      .join('');
    const finishReason = typeof candidate.finishReason === 'string' ? candidate.finishReason : undefined;
    if (!content.trim()) {
      throw new LlmError('bad_response', 'The provider returned an empty response.', { details: JSON.stringify(json).slice(0, 300), providerId });
    }
    return { content, finishReason };
  }

  const choice = Array.isArray(json.choices) ? json.choices[0] : undefined;
  if (!choice) {
    const message = providerErrorMessage(text);
    throw new LlmError('bad_response', `The provider returned no answer choices. ${message.slice(0, 200)}`, { details: message, providerId });
  }
  const rawContent = choice.message?.content ?? choice.text ?? '';
  let content = '';
  if (typeof rawContent === 'string') content = rawContent;
  else if (Array.isArray(rawContent)) {
    content = rawContent.map((part: any) => (typeof part === 'string' ? part : (part?.text ?? ''))).join('');
  }
  const finishReason = typeof choice.finish_reason === 'string' ? choice.finish_reason : undefined;
  if (!content.trim()) {
    throw new LlmError('bad_response', 'The provider returned an empty response.', { details: JSON.stringify(json).slice(0, 300), providerId });
  }
  return { content, finishReason };
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

function isTruncated(protocol: ProviderProtocol, finishReason?: string): boolean {
  if (!finishReason) return false;
  if (protocol === 'anthropic') return finishReason === 'max_tokens';
  if (protocol === 'gemini') return finishReason === 'MAX_TOKENS';
  return finishReason === 'length';
}

function needsParameterRetry(status: number, text: string): boolean {
  if (status !== 400 && status !== 422) return false;
  return /temperature|response_?format|json_object|responseMimeType|max_tokens|max_completion_tokens|unsupported|not supported|unknown (field|parameter)|invalid/i.test(text);
}

export interface GenerateResult {
  text: string;
  model: string;
  providerId: string;
  providerName: string;
  latencyMs: number;
}

export async function generateText(
  resolved: ResolvedProvider,
  messages: ChatMessage[],
  options: GenerateOptions = {},
  fetchImpl: typeof fetch = fetch,
): Promise<GenerateResult> {
  const started = Date.now();
  const timeoutMs = options.timeoutMs ?? 90_000;
  const attempts: RequestOptions[] = [
    { ...options },
    { ...options, dropTemperature: true, dropJsonMode: true },
  ];
  if (resolved.preset.protocol === 'openai') {
    attempts.push({ ...options, dropTemperature: true, dropJsonMode: true, useMaxCompletionTokens: true });
  }

  let lastError: LlmError | null = null;
  for (let index = 0; index < attempts.length; index++) {
    const attempt = attempts[index]!;
    const built = buildProviderRequest(resolved, messages, attempt);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    let raw = '';
    try {
      response = await fetchImpl(built.url, {
        method: 'POST',
        headers: built.headers,
        body: JSON.stringify(built.body),
        signal: controller.signal,
      });
      raw = await response.text();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new LlmError(
          'timeout',
          `${resolved.preset.name} did not respond within ${Math.round(timeoutMs / 1000)} seconds. Try again or pick a faster model.`,
          { providerId: resolved.preset.id },
        );
      }
      throw new LlmError(
        'network',
        `Could not reach ${resolved.preset.name}. Check your internet connection, base URL, or whether the local server (Ollama / LM Studio) is running.`,
        { details: error instanceof Error ? error.message : String(error), providerId: resolved.preset.id },
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const error = errorFromResponse(response.status, raw, response.headers.get('retry-after'), resolved.preset.id);
      if (index < attempts.length - 1 && needsParameterRetry(response.status, raw)) {
        lastError = error;
        continue;
      }
      throw error;
    }

    let parsed: ParsedCompletion;
    try {
      parsed = parseProviderCompletion(resolved.preset.protocol, raw, resolved.preset.id);
    } catch (error) {
      if (error instanceof LlmError) throw error;
      throw new LlmError('bad_response', 'Failed to read the provider response.', {
        details: error instanceof Error ? error.message : String(error),
        providerId: resolved.preset.id,
      });
    }

    if (isTruncated(resolved.preset.protocol, parsed.finishReason)) {
      throw new LlmError(
        'bad_response',
        'The model answer was truncated before completion (output token limit reached). Try again or choose a model with a larger output limit.',
        { providerId: resolved.preset.id },
      );
    }

    return {
      text: parsed.content,
      model: resolved.model,
      providerId: resolved.preset.id,
      providerName: resolved.preset.name,
      latencyMs: Date.now() - started,
    };
  }

  throw lastError ?? new LlmError('bad_response', 'The provider request failed.', { providerId: resolved.preset.id });
}

export async function generateJson(
  resolved: ResolvedProvider,
  messages: ChatMessage[],
  options: GenerateOptions = {},
  fetchImpl: typeof fetch = fetch,
): Promise<GenerateResult> {
  return generateText(resolved, messages, { json: true, ...options }, fetchImpl);
}

export async function testConnection(
  settings?: LlmSettings | null,
  options: { env?: Env; fetchImpl?: typeof fetch } = {},
): Promise<TestConnectionResult> {
  let resolved: ResolvedProvider | null;
  try {
    resolved = resolveProvider(settings, options.env ?? process.env);
  } catch (error) {
    if (error instanceof LlmError) return { ok: false, error: error.message, code: error.code };
    return { ok: false, error: 'Invalid provider configuration.', code: 'config' };
  }
  if (!resolved) {
    return {
      ok: false,
      code: 'no_key',
      error: 'Auto mode: no API key found in the server .env file. Add a key in AI Settings or choose Ollama / LM Studio for a local model.',
    };
  }
  try {
    const result = await generateText(
      resolved,
      [
        { role: 'system', content: 'You are a connection test assistant. Reply with valid JSON only, without explanations.' },
        { role: 'user', content: 'Reply with exactly this JSON: {"ok":true}' },
      ],
      { temperature: 0, maxTokens: 200, timeoutMs: 30_000, json: true },
      options.fetchImpl ?? fetch,
    );
    return { ok: true, providerId: resolved.preset.id, providerName: resolved.preset.name, model: resolved.model, latencyMs: result.latencyMs };
  } catch (error) {
    if (error instanceof LlmError) {
      return { ok: false, error: error.message, code: error.code, providerId: resolved.preset.id, model: resolved.model };
    }
    return { ok: false, error: error instanceof Error ? error.message : String(error), code: 'network' };
  }
}
