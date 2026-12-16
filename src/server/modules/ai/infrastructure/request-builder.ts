import type { ProviderProtocol } from '~/shared/types';
import { buildAnthropicUrl, buildChatCompletionsUrl, buildGeminiUrl } from '~/server/modules/ai/domain/provider-catalog';
import type { BuiltRequest, ChatMessage, RequestOptions, ResolvedProvider } from '~/server/modules/ai/domain/types';

function applyOpenCodeHeaders(headers: Record<string, string>, url: string, sessionId?: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host !== 'opencode.ai' && !host.endsWith('.opencode.ai')) return;
    headers['User-Agent'] = 'MarketPilot/0.2';
    headers['x-opencode-session'] = sessionId || crypto.randomUUID();
  } catch {
    // Relative or malformed URLs are validated elsewhere.
  }
}

function splitSystem(messages: ChatMessage[]): { system: string; rest: ChatMessage[] } {
  return {
    system: messages
      .filter((message) => message.role === 'system')
      .map((message) => message.content)
      .join('\n\n'),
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
      contents: rest.map((message) => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: message.content }],
      })),
      generationConfig,
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    return { url: buildGeminiUrl(baseUrl, model), headers, body };
  }

  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (preset.id === 'openrouter') {
    headers['HTTP-Referer'] = 'http://localhost:8787';
    headers['X-Title'] = 'MarketPilot';
  }
  const body: Record<string, unknown> = {
    model,
    messages: messages.map((message) => ({ role: message.role, content: message.content })),
  };
  if (!options.dropTemperature) body.temperature = temperature;
  if (options.useMaxCompletionTokens) body.max_completion_tokens = maxTokens;
  else body.max_tokens = maxTokens;
  if (options.json && !options.dropJsonMode) body.response_format = { type: 'json_object' };
  if (options.reasoningEffort && !options.dropReasoningEffort) body.reasoning_effort = options.reasoningEffort;
  const url = buildChatCompletionsUrl(baseUrl);
  applyOpenCodeHeaders(headers, url, options.sessionId);
  return { url, headers, body };
}
