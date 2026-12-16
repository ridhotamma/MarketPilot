import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  LlmError,
  PROVIDER_PRESETS,
  buildAnthropicUrl,
  buildChatCompletionsUrl,
  buildGeminiUrl,
  buildProviderRequest,
  errorFromResponse,
  extractJson,
  generateJson,
  generateText,
  getEnvStatus,
  getPreset,
  parseAiAnalysis,
  parseProviderCompletion,
  providerErrorMessage,
  resolveProvider,
  testConnection,
  type ChatMessage,
  type ResolvedProvider,
} from '~/server/modules/ai';

function resolved(id: string, overrides: Partial<ResolvedProvider> = {}): ResolvedProvider {
  const preset = getPreset(id);
  if (!preset) throw new Error(`missing preset ${id}`);
  return { preset, apiKey: 'test-key', model: preset.defaultModel, baseUrl: preset.baseUrl, source: 'request', ...overrides };
}

const MESSAGES: ChatMessage[] = [
  { role: 'system', content: 'You are an assistant.' },
  { role: 'user', content: 'Hello' },
];

describe('provider presets and URL helpers', () => {
  test('all presets are well-formed and include the required providers', () => {
    const ids = PROVIDER_PRESETS.map((preset) => preset.id);
    for (const required of ['openai', 'anthropic', 'gemini', 'openrouter', 'groq', 'deepseek', 'ollama', 'lmstudio', 'custom']) {
      expect(ids).toContain(required);
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(getPreset('anthropic')?.protocol).toBe('anthropic');
    expect(getPreset('gemini')?.protocol).toBe('gemini');
    expect(getPreset('openai')?.protocol).toBe('openai');
    expect(getPreset('ollama')?.requiresKey).toBe(false);
  });

  test('URL builders avoid duplicated path segments', () => {
    expect(buildChatCompletionsUrl('https://api.openai.com/v1/')).toBe('https://api.openai.com/v1/chat/completions');
    expect(buildChatCompletionsUrl('https://proxy.example/v1/chat/completions')).toBe(
      'https://proxy.example/v1/chat/completions',
    );
    expect(buildAnthropicUrl('https://api.anthropic.com')).toBe('https://api.anthropic.com/v1/messages');
    expect(buildAnthropicUrl('https://api.anthropic.com/v1')).toBe('https://api.anthropic.com/v1/messages');
    expect(buildAnthropicUrl('https://proxy.example/v1/messages')).toBe('https://proxy.example/v1/messages');
    expect(buildGeminiUrl('https://generativelanguage.googleapis.com', 'gemini-3.5-flash-lite')).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    );
    expect(buildGeminiUrl('https://proxy.example/v1beta', 'models/gemini-x')).toBe(
      'https://proxy.example/v1beta/models/gemini-x:generateContent',
    );
  });
});

describe('resolveProvider', () => {
  test('auto returns null when no env keys exist', () => {
    expect(resolveProvider(null, {})).toBeNull();
    expect(resolveProvider({ provider: 'auto' }, {})).toBeNull();
    const status = getEnvStatus({});
    expect(status.autoProviderId).toBeNull();
    expect(status.configured.openai).toBe(false);
  });

  test('auto picks env providers in the documented order', () => {
    const env: Record<string, string> = { OPENAI_API_KEY: 'sk-openai-env', ANTHROPIC_API_KEY: 'sk-ant-env' };
    const first = resolveProvider({ provider: 'auto' }, env)!;
    expect(first.preset.id).toBe('openai');
    expect(first.source).toBe('env');
    expect(first.apiKey).toBe('sk-openai-env');
    env.GEMINI_API_KEY = 'gemini-env';
    expect(resolveProvider({ provider: 'auto' }, env)!.preset.id).toBe('gemini');
    expect(getEnvStatus(env).autoProviderId).toBe('gemini');
  });

  test('explicit providers require a key unless local or custom', () => {
    expect(() => resolveProvider({ provider: 'openai' }, {})).toThrow(LlmError);
    try {
      resolveProvider({ provider: 'anthropic' }, {});
    } catch (error) {
      expect((error as LlmError).code).toBe('no_key');
    }
    expect(() => resolveProvider({ provider: 'unknown-provider' }, {})).toThrow(/Unknown provider/i);

    const env = { OPENAI_API_KEY: 'sk-env' };
    const fromEnv = resolveProvider({ provider: 'openai' }, env)!;
    expect(fromEnv.apiKey).toBe('sk-env');
    expect(fromEnv.source).toBe('env');
    expect(fromEnv.model).toBe(getPreset('openai')!.defaultModel);

    const override = resolveProvider(
      { provider: 'openai', apiKey: ' sk-user ', model: 'gpt-custom', baseUrl: 'https://proxy.example/v1/' },
      env,
    )!;
    expect(override.apiKey).toBe('sk-user');
    expect(override.model).toBe('gpt-custom');
    expect(override.baseUrl).toBe('https://proxy.example/v1');
    expect(override.source).toBe('request');
  });

  test('local runtimes and custom endpoints resolve without a key', () => {
    const ollama = resolveProvider({ provider: 'ollama' }, {})!;
    expect(ollama.apiKey).toBe('');
    expect(ollama.source).toBe('local');
    expect(ollama.baseUrl).toContain('localhost:11434');

    const custom = resolveProvider({ provider: 'custom', baseUrl: 'http://localhost:8000/v1', model: 'vllm-model' }, {})!;
    expect(custom.preset.id).toBe('custom');
    expect(custom.baseUrl).toBe('http://localhost:8000/v1');
    expect(custom.model).toBe('vllm-model');
    expect(() => resolveProvider({ provider: 'custom' }, {})).toThrow(/Base URL/i);
    expect(() => resolveProvider({ provider: 'custom', baseUrl: 'http://x/v1' }, {})).toThrow(/Model/i);
  });
});

describe('request builders', () => {
  test('OpenAI-compatible body, auth, and JSON mode', () => {
    const request = buildProviderRequest(resolved('openai'), MESSAGES, { json: true, temperature: 0.2, maxTokens: 1234 });
    expect(request.url).toBe('https://api.openai.com/v1/chat/completions');
    expect(request.headers.Authorization).toBe('Bearer test-key');
    expect(request.body).toMatchObject({
      model: getPreset('openai')!.defaultModel,
      temperature: 0.2,
      max_tokens: 1234,
      response_format: { type: 'json_object' },
    });
    expect(request.body.messages as ChatMessage[]).toHaveLength(2);

    const retry = buildProviderRequest(resolved('openai'), MESSAGES, {
      json: true,
      useMaxCompletionTokens: true,
      dropTemperature: true,
      dropJsonMode: true,
    });
    expect(retry.body.max_completion_tokens).toBe(4096);
    expect(retry.body.max_tokens).toBeUndefined();
    expect(retry.body.temperature).toBeUndefined();
    expect(retry.body.response_format).toBeUndefined();
  });

  test('OpenCode hosts receive a stable session id and app user agent', () => {
    const request = buildProviderRequest(
      resolved('custom', {
        baseUrl: 'https://opencode.ai/inference/go/openai/v1',
        model: 'deepseek-v4.1-flash',
        apiKey: 'test-key',
      }),
      MESSAGES,
      { sessionId: 'session-123' },
    );
    expect(request.url).toBe('https://opencode.ai/inference/go/openai/v1/chat/completions');
    expect(request.headers.Authorization).toBe('Bearer test-key');
    expect(request.headers['User-Agent']).toBe('MarketPilot/0.2');
    expect(request.headers['x-opencode-session']).toBe('session-123');
    const generated = buildProviderRequest(
      resolved('custom', { baseUrl: 'https://opencode.ai/inference/go/openai/v1', model: 'm', apiKey: 'k' }),
      MESSAGES,
    );
    expect(generated.headers['x-opencode-session']?.length).toBeGreaterThan(10);
  });

  test('OpenRouter adds attribution headers; Ollama omits Authorization', () => {
    const openRouter = buildProviderRequest(
      resolved('openrouter', { baseUrl: 'https://openrouter.ai/api/v1', model: 'openrouter/auto' }),
      MESSAGES,
      {},
    );
    expect(openRouter.headers['HTTP-Referer']).toBe('http://localhost:8787');
    expect(openRouter.headers['X-Title']).toBe('MarketPilot');
    const ollama = buildProviderRequest(resolved('ollama', { apiKey: '', baseUrl: 'http://localhost:11434/v1' }), MESSAGES, {});
    expect(ollama.headers.Authorization).toBeUndefined();
    expect(ollama.url).toBe('http://localhost:11434/v1/chat/completions');
  });

  test('Anthropic Messages API request', () => {
    const provider = resolved('anthropic', { baseUrl: 'https://api.anthropic.com', model: 'claude-test', apiKey: 'sk-ant' });
    const request = buildProviderRequest(provider, MESSAGES, { json: true, maxTokens: 2048, temperature: 0.4 });
    expect(request.url).toBe('https://api.anthropic.com/v1/messages');
    expect(request.headers['x-api-key']).toBe('sk-ant');
    expect(request.headers['anthropic-version']).toBe('2023-06-01');
    expect(request.headers.Authorization).toBeUndefined();
    expect(request.body).toMatchObject({
      model: 'claude-test',
      max_tokens: 2048,
      temperature: 0.4,
      system: 'You are an assistant.',
    });
    expect(request.body.messages).toEqual([{ role: 'user', content: 'Hello' }]);
  });

  test('Gemini generateContent request', () => {
    const provider = resolved('gemini', {
      baseUrl: 'https://generativelanguage.googleapis.com',
      model: 'gemini-test',
      apiKey: 'gem-key',
    });
    const request = buildProviderRequest(provider, MESSAGES, { json: true, maxTokens: 1500 });
    expect(request.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
    expect(request.headers['x-goog-api-key']).toBe('gem-key');
    expect(request.body.systemInstruction).toEqual({ parts: [{ text: 'You are an assistant.' }] });
    expect(request.body.contents).toEqual([{ role: 'user', parts: [{ text: 'Hello' }] }]);
    expect(request.body.generationConfig).toMatchObject({ maxOutputTokens: 1500, responseMimeType: 'application/json' });
  });
});

describe('response parsing and error mapping', () => {
  test('parses OpenAI content strings and arrays', () => {
    const single = parseProviderCompletion(
      'openai',
      JSON.stringify({ choices: [{ message: { content: '{"a":1}' }, finish_reason: 'stop' }] }),
      'openai',
    );
    expect(single.content).toBe('{"a":1}');
    const parts = parseProviderCompletion(
      'openai',
      JSON.stringify({
        choices: [
          {
            message: {
              content: [
                { type: 'text', text: 'hello ' },
                { type: 'text', text: 'world' },
              ],
            },
          },
        ],
      }),
      'openai',
    );
    expect(parts.content).toBe('hello world');
    expect(() => parseProviderCompletion('openai', 'not json', 'openai')).toThrow(LlmError);
    expect(() =>
      parseProviderCompletion('openai', JSON.stringify({ choices: [{ message: { content: '' } }] }), 'openai'),
    ).toThrow(/empty/i);
    expect(() =>
      parseProviderCompletion(
        'openai',
        JSON.stringify({
          choices: [
            {
              message: { content: '', reasoning_content: 'Spent the whole budget thinking...' },
              finish_reason: 'length',
            },
          ],
        }),
        'openai',
      ),
    ).toThrow(/output token limit/i);
  });

  test('parses Anthropic and Gemini payloads', () => {
    const anthropic = parseProviderCompletion(
      'anthropic',
      JSON.stringify({ content: [{ type: 'text', text: '{"ok":true}' }], stop_reason: 'end_turn' }),
      'anthropic',
    );
    expect(anthropic.content).toBe('{"ok":true}');
    expect(() => parseProviderCompletion('anthropic', JSON.stringify({ content: [] }), 'anthropic')).toThrow(/empty/i);
    const gemini = parseProviderCompletion(
      'gemini',
      JSON.stringify({
        candidates: [
          { content: { parts: [{ thought: true, text: 'thinking...' }, { text: '{"ok":true}' }] }, finishReason: 'STOP' },
        ],
      }),
      'gemini',
    );
    expect(gemini.content).toBe('{"ok":true}');
    expect(gemini.finishReason).toBe('STOP');
    expect(() =>
      parseProviderCompletion('gemini', JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }), 'gemini'),
    ).toThrow(/blocked/i);
  });

  test('maps HTTP errors to actionable codes', () => {
    expect(errorFromResponse(401, '{"error":{"message":"bad key"}}', null, 'openai').code).toBe('auth');
    expect(errorFromResponse(403, '{"error":"forbidden"}', null, 'openai').code).toBe('auth');
    expect(errorFromResponse(429, '{"error":{"message":"Rate limit reached"}}', '30', 'groq')).toMatchObject({
      code: 'rate_limit',
    });
    expect(errorFromResponse(429, '{"error":{"message":"You exceeded your current quota"}}', null, 'openai').code).toBe('quota');
    expect(errorFromResponse(402, 'insufficient credits', null, 'openrouter').code).toBe('quota');
    expect(errorFromResponse(400, '{"error":{"message":"Credit balance is too low"}}', null, 'anthropic').code).toBe('quota');
    expect(errorFromResponse(404, '{"error":{"message":"model not found"}}', null, 'openai').code).toBe('not_found');
    expect(errorFromResponse(400, '{"error":{"message":"invalid param"}}', null, 'openai').code).toBe('bad_response');
    expect(errorFromResponse(503, '<html>down</html>', null, 'openai').code).toBe('network');
    expect(providerErrorMessage('{"error":{"message":"Hello"}}')).toBe('Hello');
    expect(providerErrorMessage('{"message":"Message"}')).toBe('Message');
    expect(providerErrorMessage('plain text')).toBe('plain text');
  });
});

describe('mock provider server', () => {
  let server: ReturnType<typeof Bun.serve>;
  let baseUrl = '';
  const captured: { path: string; headers: Headers; body: any }[] = [];

  beforeAll(() => {
    server = Bun.serve({
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
        captured.push({ path: url.pathname, headers: request.headers, body });
        const json = (data: unknown, status = 200) =>
          new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

        if (url.pathname === '/v1/chat/completions') {
          if (request.headers.get('authorization') !== 'Bearer test-key')
            return json({ error: { message: 'unauthorized' } }, 401);
          if (body.model === 'retry-model' && body.response_format)
            return json({ error: { message: 'response_format is not supported with this model' } }, 400);
          if (body.model === 'effort-reject-model' && body.reasoning_effort)
            return json({ error: { message: 'reasoning_effort is not supported with this model' } }, 400);
          if (body.model === 'empty-model') return json({ choices: [{ message: { content: '' }, finish_reason: 'stop' }] });
          if (body.model === 'truncated-model')
            return json({ choices: [{ message: { content: '{"partial":' }, finish_reason: 'length' }] });
          if (body.model === 'server-error') return json({ error: { message: 'boom' } }, 500);
          return json({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    ok: true,
                    protocol: 'openai',
                    model: body.model,
                    hadFormat: Boolean(body.response_format),
                  }),
                },
                finish_reason: 'stop',
              },
            ],
          });
        }
        if (url.pathname === '/v1/messages') {
          if (request.headers.get('x-api-key') !== 'test-key' || !request.headers.get('anthropic-version'))
            return json({ error: { message: 'unauthorized' } }, 401);
          if (body.model === 'claude-cut')
            return json({ content: [{ type: 'text', text: '{"cut":' }], stop_reason: 'max_tokens' });
          return json({
            content: [
              { type: 'text', text: JSON.stringify({ ok: true, protocol: 'anthropic', hasSystem: Boolean(body.system) }) },
            ],
            stop_reason: 'end_turn',
          });
        }
        if (url.pathname.startsWith('/v1beta/models/')) {
          if (request.headers.get('x-goog-api-key') !== 'test-key') return json({ error: { message: 'unauthorized' } }, 401);
          const isCut = url.pathname.includes('gemini-cut');
          return json({
            candidates: [
              {
                content: {
                  parts: [
                    { thought: true, text: 'internal reasoning' },
                    { text: JSON.stringify({ ok: true, protocol: 'gemini', hasSystem: Boolean(body.systemInstruction) }) },
                  ],
                },
                finishReason: isCut ? 'MAX_TOKENS' : 'STOP',
              },
            ],
          });
        }
        return json({ error: { message: 'not found' } }, 404);
      },
    });
    baseUrl = `http://127.0.0.1:${server.port}/v1`;
  });

  afterAll(() => server.stop(true));

  test('OpenAI-compatible: generateJson works and retries when response_format is rejected', async () => {
    const ok = await generateJson(resolved('custom', { baseUrl, model: 'mock-model', apiKey: 'test-key' }), MESSAGES, {
      maxTokens: 256,
    });
    expect(JSON.parse(ok.text)).toEqual({ ok: true, protocol: 'openai', model: 'mock-model', hadFormat: true });
    expect(ok.providerId).toBe('custom');

    const retried = await generateJson(resolved('custom', { baseUrl, model: 'retry-model', apiKey: 'test-key' }), MESSAGES, {
      maxTokens: 256,
    });
    expect(JSON.parse(retried.text)).toEqual({ ok: true, protocol: 'openai', model: 'retry-model', hadFormat: false });
    const retryAttempts = captured.filter((call) => call.body.model === 'retry-model');
    expect(retryAttempts.length).toBe(2);
    expect(retryAttempts[0]!.body.response_format).toBeDefined();
    expect(retryAttempts[1]!.body.response_format).toBeUndefined();
  });

  test('reasoning_effort is sent when requested and dropped when the provider rejects it', async () => {
    const withEffort = await generateJson(resolved('custom', { baseUrl, model: 'mock-model', apiKey: 'test-key' }), MESSAGES, {
      maxTokens: 256,
      reasoningEffort: 'none',
    });
    expect(JSON.parse(withEffort.text).ok).toBe(true);
    expect(captured.filter((call) => call.body.model === 'mock-model').at(-1)!.body.reasoning_effort).toBe('none');

    const retried = await generateJson(
      resolved('custom', { baseUrl, model: 'effort-reject-model', apiKey: 'test-key' }),
      MESSAGES,
      { maxTokens: 256, reasoningEffort: 'none' },
    );
    expect(JSON.parse(retried.text).ok).toBe(true);
    const attempts = captured.filter((call) => call.body.model === 'effort-reject-model');
    expect(attempts).toHaveLength(2);
    expect(attempts[0]!.body.reasoning_effort).toBe('none');
    expect(attempts[1]!.body.reasoning_effort).toBeUndefined();
  });

  test('OpenAI-compatible: empty, truncated, 500, and auth errors become LlmErrors', async () => {
    await expect(
      generateText(resolved('custom', { baseUrl, model: 'empty-model', apiKey: 'test-key' }), MESSAGES),
    ).rejects.toMatchObject({ code: 'bad_response' });
    await expect(
      generateText(resolved('custom', { baseUrl, model: 'truncated-model', apiKey: 'test-key' }), MESSAGES),
    ).rejects.toMatchObject({ code: 'bad_response' });
    await expect(
      generateText(resolved('custom', { baseUrl, model: 'server-error', apiKey: 'test-key' }), MESSAGES),
    ).rejects.toMatchObject({ code: 'network', status: 500 });
    await expect(
      generateText(resolved('custom', { baseUrl, model: 'mock-model', apiKey: 'wrong-key' }), MESSAGES),
    ).rejects.toMatchObject({ code: 'auth' });
  });

  test('Anthropic protocol works end-to-end against the mock', async () => {
    const provider = resolved('anthropic', { baseUrl, model: 'claude-test', apiKey: 'test-key' });
    const result = await generateJson(provider, MESSAGES);
    expect(JSON.parse(result.text)).toEqual({ ok: true, protocol: 'anthropic', hasSystem: true });
    await expect(generateJson({ ...provider, model: 'claude-cut' }, MESSAGES)).rejects.toMatchObject({ code: 'bad_response' });
  });

  test('Gemini protocol works end-to-end against the mock', async () => {
    const provider = resolved('gemini', { baseUrl: baseUrl.replace(/\/v1$/, ''), model: 'gemini-test', apiKey: 'test-key' });
    const result = await generateJson(provider, MESSAGES);
    expect(JSON.parse(result.text)).toEqual({ ok: true, protocol: 'gemini', hasSystem: true });
    await expect(generateJson({ ...provider, model: 'gemini-cut' }, MESSAGES)).rejects.toMatchObject({ code: 'bad_response' });
  });

  test('testConnection reports helpful errors and succeeds against a working endpoint', async () => {
    const noKey = await testConnection({ provider: 'auto' }, { env: {} });
    expect(noKey.ok).toBe(false);
    expect(noKey.code).toBe('no_key');

    const ok = await testConnection({ provider: 'custom', baseUrl, model: 'mock-model', apiKey: 'test-key' }, { env: {} });
    expect(ok.ok).toBe(true);
    expect(ok.providerId).toBe('custom');
    expect(ok.model).toBe('mock-model');
    expect(typeof ok.latencyMs).toBe('number');

    const bad = await testConnection({ provider: 'custom', baseUrl, model: 'mock-model', apiKey: 'wrong-key' }, { env: {} });
    expect(bad.ok).toBe(false);
    expect(bad.code).toBe('auth');
  });

  test('timeout surfaces as a timeout error', async () => {
    const slow = Bun.serve({
      port: 0,
      async fetch() {
        await Bun.sleep(300);
        return new Response('{}');
      },
    });
    try {
      const provider = resolved('custom', { baseUrl: `http://127.0.0.1:${slow.port}`, model: 'slow', apiKey: '' });
      await expect(generateText(provider, MESSAGES, { timeoutMs: 40 })).rejects.toMatchObject({ code: 'timeout' });
    } finally {
      slow.stop(true);
    }
  });
});

describe('AI JSON extraction and sanitization', () => {
  test('extracts JSON from fences, prose, braces in strings, and trailing commas', () => {
    expect(extractJson('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Here is the result:\n{"a": {"b": "text } with brace"}, "c": 2}\nHope it helps')).toEqual({
      a: { b: 'text } with brace' },
      c: 2,
    });
    expect(extractJson('{"a": [1, 2,],}')).toEqual({ a: [1, 2] });
    expect(() => extractJson('no json at all')).toThrow(LlmError);
    expect(() => extractJson('{"a": ')).toThrow(LlmError);
  });

  test('leniently sanitizes a messy AI answer', () => {
    const messy = `Here is my analysis:
\`\`\`json
{
  "executiveSummary": "A promising idea to test.",
  "trend": {
    "score": "72",
    "verdict": "Good momentum",
    "stage": "Growing",
    "drivers": [{ "title": "Demand rising", "detail": "Many positive articles", "sourceIds": ["s1", "s99"] }],
    "risks": [
      { "title": "Competition", "severity": "HIGH", "detail": "Crowded", "mitigation": "Differentiate quality" },
      { "title": "Costs", "severity": "weird", "detail": "Rising", "mitigation": "Backup supplier" }
    ],
    "opportunities": ["Bundle deal", 123, ""]
  },
  "positioning": {
    "offerIdeas": [{ "name": "Starter package", "description": "Core offer bundle", "price": "45", "role": "Bundle" }]
  },
  "pricing": { "recommendedPrice": "29", "priceMin": "18", "priceMax": 42, "rationale": "Market price", "bundleIdeas": ["Add-on"] },
  "costModelDraft": {
    "costItems": [
      { "name": "Materials", "qtyPerUnit": "2", "unit": "unit", "packPrice": "14", "packSize": 1, "packUnit": "unit" },
      { "name": "Broken", "qtyPerUnit": 0, "unit": "unit", "packPrice": -5, "packSize": 0, "packUnit": "unit" }
    ],
    "packagingCostPerUnit": 1.5,
    "wastagePct": 200,
    "platformFeePct": 15,
    "costItems_extra": true
  },
  "location": { "topAreas": [{ "name": "Downtown", "reason": "Near commuters", "suggestedMicroLocations": ["Main St"] }] },
  "confidence": "HIGH",
  "dataGaps": ["Local prices not surveyed"],
  "unknownField": true
}
\`\`\``;
    const analysis = parseAiAnalysis(messy);
    expect(analysis.executiveSummary).toContain('promising');
    expect(analysis.trend?.score).toBe(72);
    expect(analysis.trend?.risks?.[0]?.severity).toBe('high');
    expect(analysis.trend?.risks?.[1]?.severity).toBe('medium');
    expect(analysis.trend?.opportunities).toEqual(['Bundle deal', '123']);
    expect(analysis.positioning?.offerIdeas).toHaveLength(1);
    expect(analysis.positioning?.offerIdeas?.[0]).toMatchObject({
      name: 'Starter package',
      description: 'Core offer bundle',
      price: 45,
      role: 'Bundle',
    });
    expect(analysis.pricing?.recommendedPrice).toBe(29);
    expect(analysis.pricing?.priceMin).toBe(18);
    expect(analysis.pricing?.priceMax).toBe(42);
    expect(analysis.costModelDraft?.costItems).toHaveLength(1);
    expect(analysis.costModelDraft?.costItems?.[0]).toMatchObject({
      id: 'ai-cost-item-1',
      name: 'Materials',
      qtyPerUnit: 2,
      unit: 'unit',
      packUnit: 'unit',
    });
    expect(analysis.costModelDraft?.packagingCostPerUnit).toBe(1.5);
    expect(analysis.costModelDraft?.wastagePct).toBe(30);
    expect(analysis.location?.topAreas?.[0]?.suggestedMicroLocations).toEqual(['Main St']);
    expect(analysis.confidence).toBe('high');
    expect(analysis.dataGaps).toEqual(['Local prices not surveyed']);
  });

  test('non-object JSON throws a validation error and empty objects sanitize safely', () => {
    expect(() => parseAiAnalysis('[]')).toThrow(LlmError);
    const empty = parseAiAnalysis('{}');
    expect(empty.executiveSummary).toBeUndefined();
    expect(empty.sourceInsights).toEqual([]);
    expect(empty.dataGaps).toEqual([]);
  });
});
