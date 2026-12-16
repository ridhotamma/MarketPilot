import { LlmError } from '~/server/modules/ai/domain/errors';

/**
 * Robust JSON extraction from LLM answers: strips code fences, respects
 * strings/escapes when matching braces, and tolerates trailing commas.
 */
export function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^```(?:json|JSON)?\s*/m, '')
    .replace(/```\s*$/m, '')
    .trim();

  const direct = tryParse(cleaned);
  if (direct) return direct.value;

  const start = cleaned.indexOf('{');
  if (start === -1)
    throw new LlmError('validation', 'The AI answer does not contain a JSON object.', { details: text.slice(0, 300) });

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let index = start; index < cleaned.length; index++) {
    const char = cleaned[index]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth++;
    else if (char === '}') {
      depth--;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end === -1)
    throw new LlmError('validation', 'The JSON object in the AI answer is incomplete (possibly truncated).', {
      details: text.slice(-300),
    });

  const candidate = cleaned.slice(start, end + 1);
  const parsed = tryParse(candidate) ?? tryParse(candidate.replace(/,\s*([}\]])/g, '$1'));
  if (parsed) return parsed.value;
  throw new LlmError('validation', 'The AI answer is not valid JSON.', { details: candidate.slice(0, 300) });
}

function tryParse(text: string): { value: unknown } | null {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return null;
  }
}
