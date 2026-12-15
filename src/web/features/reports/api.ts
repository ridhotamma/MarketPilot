import type { AnalysisReport, ReportSummary } from '~/shared/types';
import { apiRequest } from '~/web/api/http';

export async function fetchReports(signal?: AbortSignal): Promise<ReportSummary[]> {
  const { reports } = await apiRequest<{ reports: ReportSummary[] }>('/api/reports', { signal });
  return reports;
}

export async function fetchReport(id: string, signal?: AbortSignal): Promise<AnalysisReport> {
  const { report } = await apiRequest<{ report: AnalysisReport }>(`/api/reports/${encodeURIComponent(id)}`, { signal });
  return report;
}

export function deleteReport(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/api/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function clearReports(): Promise<{ deleted: number }> {
  return apiRequest<{ deleted: number }>('/api/reports', { method: 'DELETE' });
}
