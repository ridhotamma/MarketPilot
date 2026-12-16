import { useQuery } from '@tanstack/react-query';
import { fetchReport, fetchReports } from '~/web/features/reports/api';

export const reportKeys = {
  all: ['reports'] as const,
  list: () => ['reports', 'list'] as const,
  details: () => ['reports', 'detail'] as const,
  detail: (id: string) => ['reports', 'detail', id] as const,
};

export function useReportsQuery() {
  return useQuery({
    queryKey: reportKeys.list(),
    queryFn: ({ signal }) => fetchReports(signal),
  });
}

export function useReportQuery(id: string) {
  return useQuery({
    queryKey: reportKeys.detail(id),
    queryFn: ({ signal }) => fetchReport(id, signal),
    enabled: Boolean(id),
    retry: false,
  });
}
