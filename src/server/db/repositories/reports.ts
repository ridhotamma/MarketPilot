import type { AnalysisReport, AiStatus, ReportRecord, ReportSummary } from '~/shared/types';
import { getCategory } from '~/shared/data/categories';
import { clamp } from '~/shared/format';
import type { Db } from '~/server/db/database';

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

export function summarizeReport(report: AnalysisReport): ReportSummary {
  const baseScenario =
    report.cogs.result.scenarios.find((scenario) => scenario.key === 'base') ?? report.cogs.result.scenarios[1];
  const category = getCategory(report.brief.categoryId);
  return {
    id: report.id,
    createdAt: report.createdAt,
    idea: report.brief.idea,
    categoryId: report.brief.categoryId,
    categoryLabel: category.shortLabel,
    city: report.brief.city,
    budget: report.brief.budget,
    engine: report.engine,
    aiStatus: report.ai.status,
    ...(report.ai.providerName ? { providerName: report.ai.providerName } : {}),
    ...(report.ai.model ? { model: report.ai.model } : {}),
    overallScore: report.scores.overall,
    overallLabel: report.scores.label,
    recommendedPrice: report.pricing.recommendedPrice,
    directCostPerPortion: Math.round(report.cogs.result.directCostPerPortion),
    grossMarginPct: Math.round(report.cogs.result.grossMarginPct * 100) / 100,
    baseMonthlyProfit: Math.round(baseScenario?.profitMonthly ?? 0),
    topDistrict: report.location.top[0]?.name ?? '-',
    topDistrictScore: report.location.top[0]?.score ?? 0,
  };
}

/** Persist (insert or replace) a completed report. */
export function saveReport(db: Db, report: AnalysisReport): ReportSummary {
  const summary = summarizeReport(report);
  const now = new Date().toISOString();
  db.query(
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
  ).run(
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

export function listReports(db: Db, limit = 30): ReportSummary[] {
  const safeLimit = clamp(Math.round(limit), 1, 100);
  const rows = db
    .query<ReportRow, [number]>(
      `SELECT id, created_at, updated_at, idea, category_id, category_label, city, budget, engine, ai_status,
        provider_name, model, overall_score, overall_label, recommended_price, direct_cost_per_portion,
        gross_margin_pct, base_monthly_profit, top_district, top_district_score, '' AS brief_json, '' AS report_json
       FROM reports ORDER BY created_at DESC LIMIT ?1`,
    )
    .all(safeLimit);
  return rows.map(rowToSummary);
}

export function getReport(db: Db, id: string): ReportRecord | null {
  const row = db.query<ReportRow, [string]>('SELECT * FROM reports WHERE id = ?1').get(id);
  if (!row) return null;
  try {
    const brief = JSON.parse(row.brief_json) as ReportRecord['brief'];
    const report = JSON.parse(row.report_json) as AnalysisReport;
    return { ...rowToSummary(row), brief, report };
  } catch {
    return null;
  }
}

export function deleteReport(db: Db, id: string): boolean {
  const result = db.query('DELETE FROM reports WHERE id = ?1').run(id);
  return result.changes > 0;
}

export function clearReports(db: Db): number {
  const result = db.query('DELETE FROM reports').run();
  return result.changes;
}

export function countReports(db: Db): number {
  const row = db.query<{ count: number }, []>('SELECT COUNT(*) AS count FROM reports').get();
  return row?.count ?? 0;
}
