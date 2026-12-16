import { count, desc, eq } from 'drizzle-orm';
import type { AnalysisReport, ReportSummary } from '~/shared/types';
import { clamp } from '~/shared/format';
import type { Db } from '~/server/kernel/database';
import { reports, type ReportRow } from '~/server/kernel/database/schema';
import { summarizeReport } from '~/server/modules/reports/domain/report-summary';
import type { ReportRepository } from '~/server/modules/reports/domain/report.repository';

const summaryColumns = {
  id: reports.id,
  createdAt: reports.createdAt,
  idea: reports.idea,
  categoryId: reports.categoryId,
  categoryLabel: reports.categoryLabel,
  city: reports.city,
  budget: reports.budget,
  engine: reports.engine,
  aiStatus: reports.aiStatus,
  providerName: reports.providerName,
  model: reports.model,
  overallScore: reports.overallScore,
  overallLabel: reports.overallLabel,
  recommendedPrice: reports.recommendedPrice,
  directCostPerPortion: reports.directCostPerPortion,
  grossMarginPct: reports.grossMarginPct,
  baseMonthlyProfit: reports.baseMonthlyProfit,
  topDistrict: reports.topDistrict,
  topDistrictScore: reports.topDistrictScore,
};

type ReportSummaryRow = Pick<ReportRow, keyof typeof summaryColumns>;

function rowToSummary(row: ReportSummaryRow): ReportSummary {
  return {
    id: row.id,
    createdAt: row.createdAt,
    idea: row.idea,
    categoryId: row.categoryId,
    categoryLabel: row.categoryLabel,
    city: row.city,
    budget: row.budget,
    engine: row.engine,
    aiStatus: row.aiStatus,
    ...(row.providerName ? { providerName: row.providerName } : {}),
    ...(row.model ? { model: row.model } : {}),
    overallScore: row.overallScore,
    overallLabel: row.overallLabel,
    recommendedPrice: row.recommendedPrice,
    directCostPerPortion: row.directCostPerPortion,
    grossMarginPct: row.grossMarginPct,
    baseMonthlyProfit: row.baseMonthlyProfit,
    topDistrict: row.topDistrict,
    topDistrictScore: row.topDistrictScore,
  };
}

/** Drizzle/SQLite adapter for persisted analysis reports. */
export class DrizzleReportRepository implements ReportRepository {
  constructor(private readonly db: Db) {}

  save(report: AnalysisReport): ReportSummary {
    const summary = summarizeReport(report);
    const now = new Date().toISOString();
    const mutable = {
      idea: summary.idea,
      categoryId: summary.categoryId,
      categoryLabel: summary.categoryLabel,
      city: summary.city,
      budget: summary.budget,
      engine: summary.engine,
      aiStatus: summary.aiStatus,
      providerName: summary.providerName ?? null,
      model: summary.model ?? null,
      overallScore: summary.overallScore,
      overallLabel: summary.overallLabel,
      recommendedPrice: summary.recommendedPrice,
      directCostPerPortion: Math.round(summary.directCostPerPortion),
      grossMarginPct: summary.grossMarginPct,
      baseMonthlyProfit: summary.baseMonthlyProfit,
      topDistrict: summary.topDistrict,
      topDistrictScore: summary.topDistrictScore,
      briefJson: JSON.stringify(report.brief),
      reportJson: JSON.stringify(report),
    };

    this.db
      .insert(reports)
      .values({ id: summary.id, createdAt: report.createdAt, updatedAt: now, ...mutable })
      .onConflictDoUpdate({
        target: reports.id,
        set: { updatedAt: now, ...mutable },
      })
      .run();

    return summary;
  }

  list(limit: number): ReportSummary[] {
    const safeLimit = clamp(Math.round(limit), 1, 100);
    return this.db.select(summaryColumns).from(reports).orderBy(desc(reports.createdAt)).limit(safeLimit).all().map(rowToSummary);
  }

  findReportById(id: string): AnalysisReport | null {
    const row = this.db.select({ reportJson: reports.reportJson }).from(reports).where(eq(reports.id, id)).get();
    if (!row) return null;
    try {
      return JSON.parse(row.reportJson) as AnalysisReport;
    } catch {
      return null;
    }
  }

  delete(id: string): boolean {
    return this.db.delete(reports).where(eq(reports.id, id)).returning({ id: reports.id }).all().length > 0;
  }

  clear(): number {
    return this.db.delete(reports).returning({ id: reports.id }).all().length;
  }

  count(): number {
    return this.db.select({ count: count() }).from(reports).get()?.count ?? 0;
  }
}
