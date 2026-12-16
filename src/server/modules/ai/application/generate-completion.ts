import type { LlmSettings, TestConnectionResult } from '~/shared/types';
import { LlmError } from '~/server/modules/ai/domain/errors';
import type {
  ChatMessage,
  GenerateOptions,
  GenerateResult,
  RequestOptions,
  ResolvedProvider,
} from '~/server/modules/ai/domain/types';
import { resolveProvider, type Env } from '~/server/modules/ai/application/provider-resolver';
import { buildProviderRequest } from '~/server/modules/ai/infrastructure/request-builder';
import {
  errorFromResponse,
  isTruncated,
  needsParameterRetry,
  parseProviderCompletion,
  TRUNCATED_RESPONSE_MESSAGE,
  type ParsedCompletion,
} from '~/server/modules/ai/infrastructure/response-parser';

export async function generateText(
  resolved: ResolvedProvider,
  messages: ChatMessage[],
  options: GenerateOptions = {},
  fetchImpl: typeof fetch = fetch,
): Promise<GenerateResult> {
  const started = Date.now();
  const timeoutMs = options.timeoutMs ?? 90_000;
  const sessionId = crypto.randomUUID();
  const baseOptions: RequestOptions = { ...options, sessionId };
  const minimalOptions: RequestOptions = { ...baseOptions, dropTemperature: true, dropJsonMode: true };
  const attempts: RequestOptions[] = [baseOptions];
  if (options.reasoningEffort) {
    attempts.push({ ...baseOptions, dropReasoningEffort: true });
    attempts.push({ ...minimalOptions, dropReasoningEffort: true });
  } else {
    attempts.push(minimalOptions);
  }
  if (resolved.preset.protocol === 'openai') {
    attempts.push({
      ...minimalOptions,
      ...(options.reasoningEffort ? { dropReasoningEffort: true } : {}),
      useMaxCompletionTokens: true,
    });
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
      throw new LlmError('bad_response', TRUNCATED_RESPONSE_MESSAGE, { providerId: resolved.preset.id });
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
      error:
        'Auto mode: no API key found in the server .env file. Add a key in AI Settings or choose Ollama / LM Studio for a local model.',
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
    return {
      ok: true,
      providerId: resolved.preset.id,
      providerName: resolved.preset.name,
      model: resolved.model,
      latencyMs: result.latencyMs,
    };
  } catch (error) {
    if (error instanceof LlmError) {
      return { ok: false, error: error.message, code: error.code, providerId: resolved.preset.id, model: resolved.model };
    }
    return { ok: false, error: error instanceof Error ? error.message : String(error), code: 'network' };
  }
}
