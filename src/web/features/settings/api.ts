import type { LlmSettings, TestConnectionResult } from '~/shared/types';
import { apiRequest } from '~/web/api/http';

export function testAiConnection(settings: LlmSettings | null, signal?: AbortSignal): Promise<TestConnectionResult> {
  return apiRequest<TestConnectionResult>('/api/ai/test', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ settings }),
    signal,
  });
}
