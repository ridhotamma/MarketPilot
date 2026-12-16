import type { AnalysisReport, ReportSummary } from '~/shared/types';
import { getTemplate } from '~/shared/data/templates';

/** Derive the denormalized list-view summary from a full analysis report. */
export function summarizeReport(report: AnalysisReport): ReportSummary {
  const baseScenario =
    report.economics.result.scenarios.find((scenario) => scenario.key === 'base') ?? report.economics.result.scenarios[1];
  const template = getTemplate(report.brief.categoryId);
  return {
    id: report.id,
    createdAt: report.createdAt,
    idea: report.brief.idea,
    categoryId: report.brief.categoryId,
    categoryLabel: template.shortLabel,
    location: report.brief.location,
    budget: report.brief.budget,
    engine: report.engine,
    aiStatus: report.ai.status,
    ...(report.ai.providerName ? { providerName: report.ai.providerName } : {}),
    ...(report.ai.model ? { model: report.ai.model } : {}),
    overallScore: report.scores.overall,
    overallLabel: report.scores.label,
    recommendedPrice: report.pricing.recommendedPrice,
    directCostPerUnit: Math.round(report.economics.result.directCostPerUnit),
    grossMarginPct: Math.round(report.economics.result.grossMarginPct * 100) / 100,
    baseMonthlyProfit: Math.round(baseScenario?.profitMonthly ?? 0),
    topArea: report.location.top[0]?.name ?? '-',
    topAreaScore: report.location.top[0]?.score ?? 0,
  };
}
