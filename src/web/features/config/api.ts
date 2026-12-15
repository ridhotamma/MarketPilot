import type { AppConfig } from '~/shared/types';
import { apiRequest } from '~/web/api/http';

export function fetchConfig(signal?: AbortSignal): Promise<AppConfig> {
  return apiRequest<AppConfig>('/api/config', { signal });
}
