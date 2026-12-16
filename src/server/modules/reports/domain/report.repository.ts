import type { AnalysisReport, ReportSummary } from '~/shared/types';

/** Port: persistence boundary for saved analysis reports. */
export interface ReportRepository {
  save(report: AnalysisReport): ReportSummary;
  list(limit: number): ReportSummary[];
  findReportById(id: string): AnalysisReport | null;
  delete(id: string): boolean;
  clear(): number;
  count(): number;
}
