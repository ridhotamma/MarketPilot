import type { AnalysisReport, AiStatus, ReportSummary } from '~/shared/types';
import { clamp } from '~/shared/format';
import type { Db } from '~/server/kernel/database';
import { summarizeReport } from '../domain/report-summary';
import type { ReportRepository } from '../domain/report.repository';

interface ReportRow {
  id: string;
  created_at: string;
  updated_at: string;
  idea: string;
  category_id: string;
  category_label: string;
  city: string;
  budget: number;
  engine: AnalysisReport['engine'];
  ai_status: AiStatus;
  provider_name: string | null;
  model: string | null;
  overall_score: number;
  overall_label: string;
  recommended_price: number;
  direct_cost_per_portion: number;
  gross_margin_pct: number;
  base_monthly_profit: number;
  top_district: string;
  top_district_score: number;
  brief_json: string;
  report_json: string;
}

function rowToSummary(row: ReportRow): ReportSummary {
  return {
    id: row.id,
    createdAt: row.created_at,
    idea: row.idea,
    categoryId: row.category_id,
    categoryLabel: row.category_label,
    city: row.city,
    budget: row.budget,
    engine: row.engine,
    aiStatus: row.ai_status,
    ...(row.provider_name ? { providerName: row.provider_name } : {}),
    ...(row.model ? { model: row.model } : {}),
    overallScore: row.overall_score,
    overallLabel: row.overall_label,
    recommendedPrice: row.recommended_price,
    directCostPerPortion: row.direct_cost_per_portion,
    grossMarginPct: row.gross_margin_pct,
    baseMonthlyProfit: row.base_monthly_profit,
    topDistrict: row.top_district,
    topDistrictScore: row.top_district_score,
  };
}

/** SQLite adapter for persisted analysis reports. */
export class SqliteReportRepository implements ReportRepository {
  constructor(private readonly db: Db) {}

  save(report: AnalysisReport): ReportSummary {
    const summary = summarizeReport(report);
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO reports (
          id, created_at, updated_at, idea, category_id, category_label, city, budget, engine, ai_status,
          provider_name, model, overall_score, overall_label, recommended_price, direct_cost_per_portion,
          gross_margin_pct, base_monthly_profit, top_district, top_district_score, brief_json, report_json
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22)
        ON CONFLICT(id) DO UPDATE SET
          updated_at = excluded.updated_at, idea = excluded.idea, category_id = excluded.category_id,
          category_label = excluded.category_label, city = excluded.city, budget = excluded.budget,
          engine = excluded.engine, ai_status = excluded.ai_status, provider_name = excluded.provider_name,
          model = excluded.model, overall_score = excluded.overall_score, overall_label = excluded.overall_label,
          recommended_price = excluded.recommended_price, direct_cost_per_portion = excluded.direct_cost_per_portion,
          gross_margin_pct = excluded.gross_margin_pct, base_monthly_profit = excluded.base_monthly_profit,
          top_district = excluded.top_district, top_district_score = excluded.top_district_score,
          brief_json = excluded.brief_json, report_json = excluded.report_json`,
      )
      .run(
        summary.id,
        report.createdAt,
        now,
        summary.idea,
        summary.categoryId,
        summary.categoryLabel,
        summary.city,
        summary.budget,
        summary.engine,
        summary.aiStatus,
        summary.providerName ?? null,
        summary.model ?? null,
        summary.overallScore,
        summary.overallLabel,
        summary.recommendedPrice,
        Math.round(summary.directCostPerPortion),
        summary.grossMarginPct,
        summary.baseMonthlyProfit,
        summary.topDistrict,
        summary.topDistrictScore,
        JSON.stringify(report.brief),
        JSON.stringify(report),
      );
    return summary;
  }

  list(limit: number): ReportSummary[] {
    const safeLimit = clamp(Math.round(limit), 1, 100);
    const rows = this.db
      .query<ReportRow, [number]>(
        `SELECT id, created_at, updated_at, idea, category_id, category_label, city, budget, engine, ai_status,
          provider_name, model, overall_score, overall_label, recommended_price, direct_cost_per_portion,
          gross_margin_pct, base_monthly_profit, top_district, top_district_score,
          '' AS brief_json, '' AS report_json
         FROM reports ORDER BY created_at DESC LIMIT ?1`,
      )
      .all(safeLimit);
    return rows.map(rowToSummary);
  }

  findReportById(id: string): AnalysisReport | null {
    const row = this.db.query<ReportRow, [string]>('SELECT * FROM reports WHERE id = ?1').get(id);
    if (!row) return null;
    try {
      return JSON.parse(row.report_json) as AnalysisReport;
    } catch {
      return null;
    }
  }

  delete(id: string): boolean {
    return this.db.query('DELETE FROM reports WHERE id = ?1').run(id).changes > 0;
  }

  clear(): number {
    return this.db.query('DELETE FROM reports').run().changes;
  }

  count(): number {
    return this.db.query<{ count: number }, []>('SELECT COUNT(*) AS count FROM reports').get()?.count ?? 0;
  }
}
