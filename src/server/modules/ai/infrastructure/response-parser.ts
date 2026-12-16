import type { ProviderProtocol } from '~/shared/types';
import { LlmError } from '~/server/modules/ai/domain/errors';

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
    return new LlmError('auth', `The provider rejected the API key (${status}). Check the key and its permissions.`, {
      status,
      details,
      providerId,
    });
  }
  if (status === 429) {
    if (/quota|billing|credit|kredit|exceeded your current quota/i.test(lower)) {
      return new LlmError(
        'quota',
        `Quota or credits for ${providerId} are exhausted or inactive (429). Check billing or try another model.`,
        { status, details, providerId },
      );
    }
    return new LlmError(
      'rate_limit',
      `Rate limited by the provider (429).${retryAfter ? ` Retry after ${retryAfter} seconds.` : ' Wait a moment and try again.'}`,
      { status, details, providerId },
    );
  }
  if (status === 402 || /insufficient credits|insufficient_quota|credit balance|billing/i.test(lower)) {
    return new LlmError(
      'quota',
      `Account credits or quota for ${providerId} are insufficient. Top up or choose another provider.`,
      { status, details, providerId },
    );
  }
  if (status === 404) {
    return new LlmError('not_found', 'Model or endpoint not found (404). Check the model name and base URL in AI Settings.', {
      status,
      details,
      providerId,
    });
  }
  if (status === 400 || status === 422) {
    return new LlmError('bad_response', `The provider rejected the request (${status}). ${details.slice(0, 220)}`, {
      status,
      details,
      providerId,
    });
  }
  return new LlmError('network', `The provider returned status ${status}. ${details.slice(0, 200)}`, {
    status,
    details,
    providerId,
  });
}

export interface ParsedCompletion {
  content: string;
  finishReason?: string;
}

export const TRUNCATED_RESPONSE_MESSAGE =
  'The model ran out of output tokens before finishing its answer (output token limit reached). Try again or choose a model with a larger output limit.';

function truncatedResponseError(providerId: string): LlmError {
  return new LlmError('bad_response', TRUNCATED_RESPONSE_MESSAGE, { providerId });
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
      if (isTruncated('anthropic', finishReason)) {
        throw truncatedResponseError(providerId);
      }
      throw new LlmError('bad_response', 'The provider returned an empty response.', {
        details: JSON.stringify(json).slice(0, 300),
        providerId,
      });
    }
    return { content, finishReason };
  }

  if (protocol === 'gemini') {
    const candidate = Array.isArray(json.candidates) ? json.candidates[0] : undefined;
    if (!candidate) {
      const blockReason = json.promptFeedback?.blockReason;
      throw new LlmError(
        'bad_response',
        blockReason
          ? `The request was blocked by Gemini safety filters (${blockReason}). Try rephrasing the idea.`
          : 'Gemini returned no answer candidates.',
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
      if (isTruncated('gemini', finishReason)) {
        throw truncatedResponseError(providerId);
      }
      throw new LlmError('bad_response', 'The provider returned an empty response.', {
        details: JSON.stringify(json).slice(0, 300),
        providerId,
      });
    }
    return { content, finishReason };
  }

  const choice = Array.isArray(json.choices) ? json.choices[0] : undefined;
  if (!choice) {
    const message = providerErrorMessage(text);
    throw new LlmError('bad_response', `The provider returned no answer choices. ${message.slice(0, 200)}`, {
      details: message,
      providerId,
    });
  }
  const rawContent = choice.message?.content ?? choice.text ?? '';
  let content = '';
  if (typeof rawContent === 'string') content = rawContent;
  else if (Array.isArray(rawContent)) {
    content = rawContent.map((part: any) => (typeof part === 'string' ? part : (part?.text ?? ''))).join('');
  }
  const finishReason = typeof choice.finish_reason === 'string' ? choice.finish_reason : undefined;
  if (!content.trim()) {
    if (isTruncated('openai', finishReason)) {
      throw truncatedResponseError(providerId);
    }
    throw new LlmError('bad_response', 'The provider returned an empty response.', {
      details: JSON.stringify(json).slice(0, 300),
      providerId,
    });
  }
  return { content, finishReason };
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

export function isTruncated(protocol: ProviderProtocol, finishReason?: string): boolean {
  if (!finishReason) return false;
  if (protocol === 'anthropic') return finishReason === 'max_tokens';
  if (protocol === 'gemini') return finishReason === 'MAX_TOKENS';
  return finishReason === 'length';
}

export function needsParameterRetry(status: number, text: string): boolean {
  if (status !== 400 && status !== 422) return false;
  return /temperature|reasoning_effort|response_?format|json_object|responseMimeType|max_tokens|max_completion_tokens|unsupported|not supported|unknown (field|parameter)|invalid/i.test(
    text,
  );
}
