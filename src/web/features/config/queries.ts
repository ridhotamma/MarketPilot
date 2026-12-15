import { useQuery } from '@tanstack/react-query';
import { fetchConfig } from './api';

export const configKeys = { all: ['config'] as const };

export function useConfigQuery() {
  return useQuery({
    queryKey: configKeys.all,
    queryFn: ({ signal }) => fetchConfig(signal),
    staleTime: 5 * 60_000,
  });
}
