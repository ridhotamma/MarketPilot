import type { AnalysisReport, ReportSummary } from '~/shared/types';
import type { ReportRepository } from '~/server/modules/reports/domain/report.repository';

/** Reports application service: use cases over the repository port. */
export class ReportService {
  constructor(private readonly repository: ReportRepository) {}

  save(report: AnalysisReport): ReportSummary {
    return this.repository.save(report);
  }

  list(limit = 30): ReportSummary[] {
    return this.repository.list(limit);
  }

  get(id: string): AnalysisReport | null {
    return this.repository.findReportById(id);
  }

  delete(id: string): boolean {
    return this.repository.delete(id);
  }

  clear(): number {
    return this.repository.clear();
  }

  count(): number {
    return this.repository.count();
  }
}
