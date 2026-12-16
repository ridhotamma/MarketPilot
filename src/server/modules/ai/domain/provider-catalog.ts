import type { LlmSettings, ProviderPreset } from '~/shared/types';

/** Provider catalog + protocol URL builders (domain policy, no I/O). */

/**
 * Provider presets. Anything speaking the OpenAI Chat Completions protocol works
 * through the "openai" adapter, so adding a provider usually means adding one entry.
 * Model IDs change fast — every field is editable in the Settings drawer.
 */
export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6.1-terra',
    modelSuggestions: ['gpt-6.1-terra', 'gpt-6.2-sol', 'gpt-6-luna', 'gpt-6.2-astra'],
    envKeys: ['OPENAI_API_KEY'],
    requiresKey: true,
    description: 'GPT models from OpenAI (paid per token used).',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-sonnet-5-5',
    modelSuggestions: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
    envKeys: ['ANTHROPIC_API_KEY'],
    requiresKey: true,
    description: 'Claude models from Anthropic (paid per token used).',
    keyUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-3.5-flash-lite',
    modelSuggestions: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon'],
    envKeys: ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY'],
    requiresKey: true,
    description: 'Gemini from Google AI Studio — free tier available on some models.',
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/auto',
    modelSuggestions: ['openrouter/auto', 'google/gemini-3.5-flash-lite', 'anthropic/claude-haiku-5-5', 'openai/gpt-6.1-terra'],
    envKeys: ['OPENROUTER_API_KEY'],
    requiresKey: true,
    description: 'One key for hundreds of models, including several free models.',
    keyUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'groq',
    name: 'Groq',
    protocol: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-120b',
    modelSuggestions: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    envKeys: ['GROQ_API_KEY'],
    requiresKey: true,
    description: 'Very fast inference with a limited free quota.',
    keyUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    modelSuggestions: ['deepseek-chat', 'deepseek-reasoner'],
    envKeys: ['DEEPSEEK_API_KEY'],
    requiresKey: true,
    description: 'DeepSeek models with low per-token pricing.',
    keyUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    protocol: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    modelSuggestions: ['mistral-small-latest', 'mistral-medium-latest', 'open-mistral-nemo'],
    envKeys: ['MISTRAL_API_KEY'],
    requiresKey: true,
    description: 'Mistral models with a free tier for experimentation.',
    keyUrl: 'https://console.mistral.ai/api-keys',
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    protocol: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-4-fast',
    modelSuggestions: ['grok-4-fast', 'grok-3-mini', 'grok-4'],
    envKeys: ['XAI_API_KEY'],
    requiresKey: true,
    description: 'Grok models from xAI.',
    keyUrl: 'https://console.x.ai',
  },
  {
    id: 'together',
    name: 'Together AI',
    protocol: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    modelSuggestions: ['meta-llama/Llama-3.3-70B-Instruct-Turbo', 'Qwen/Qwen2.5-72B-Instruct-Turbo'],
    envKeys: ['TOGETHER_API_KEY'],
    requiresKey: true,
    description: 'Hosting for many open-source models.',
    keyUrl: 'https://api.together.ai/settings/api-keys',
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    protocol: 'openai',
    baseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'llama-3.3-70b',
    modelSuggestions: ['llama-3.3-70b', 'llama3.1-8b', 'qwen-3-32b'],
    envKeys: ['CEREBRAS_API_KEY'],
    requiresKey: true,
    description: 'Ultra-fast open-source inference with a free quota.',
    keyUrl: 'https://cloud.cerebras.ai',
  },
  {
    id: 'ollama',
    name: 'Ollama (local)',
    protocol: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    modelSuggestions: ['llama3.2', 'qwen3:8b', 'gemma3:4b', 'mistral:7b'],
    envKeys: ['OLLAMA_MODEL'],
    requiresKey: false,
    local: true,
    description: 'Run models on your own machine. Free, no key, data never leaves your computer.',
    keyUrl: 'https://ollama.com/download',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (local)',
    protocol: 'openai',
    baseUrl: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    modelSuggestions: ['local-model'],
    envKeys: ['LMSTUDIO_MODEL'],
    requiresKey: false,
    local: true,
    description: 'Local OpenAI-compatible server from LM Studio. Free and offline.',
    keyUrl: 'https://lmstudio.ai',
  },
  {
    id: 'custom',
    name: 'Other OpenAI-compatible',
    protocol: 'openai',
    baseUrl: '',
    defaultModel: '',
    modelSuggestions: [],
    envKeys: ['CUSTOM_API_KEY'],
    requiresKey: false,
    description: 'Any endpoint compatible with /chat/completions (vLLM, LiteLLM, proxy, gateway).',
  },
];

export const AUTO_ENV_ORDER = [
  'gemini',
  'openai',
  'anthropic',
  'openrouter',
  'groq',
  'deepseek',
  'mistral',
  'xai',
  'together',
  'cerebras',
] as const;

export function getPreset(id: string): ProviderPreset | undefined {
  return PROVIDER_PRESETS.find((preset) => preset.id === id);
}

export function getModelEnvKey(id: string): string {
  return `${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_MODEL`;
}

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
