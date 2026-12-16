import type { AnalysisReport, ReportSummary } from '~/shared/types';
import { getCategory } from '~/shared/data/categories';

/** Derive the denormalized list-view summary from a full analysis report. */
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
