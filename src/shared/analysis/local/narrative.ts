import type { CogsResult, IdeaBrief } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { formatCurrency, formatPercent } from '~/shared/format';

export function buildLocalExecutiveSummary(args: {
  brief: IdeaBrief;
  scores: { overall: number; label: string; trend: number; margin: number; location: number };
  pricing: { recommendedPrice: number };
  result: CogsResult;
  locationTop: { name: string; hotspots: string[] }[];
  category: CategoryTemplate;
}): string {
  const { brief, scores, pricing, result, locationTop } = args;
  const top = locationTop[0];
  const base = result.scenarios.find((scenario) => scenario.key === 'base');
  const marginText = result.isValid
    ? `Gross margin is ${formatPercent(result.grossMarginPct)} and projected net profit in the realistic scenario is ${base ? `${formatCurrency(base.profitMonthly, { compact: true })}/month` : '-'} after fixed costs.`
    : 'The cost structure is not valid yet — complete the COGS draft in the Pricing & COGS tab.';
  return `"${brief.idea}" in ${brief.city} scores ${scores.overall}/100 (${scores.label}). The suggested price is ${formatCurrency(pricing.recommendedPrice)} with direct COGS of ${formatCurrency(result.directCostPerPortion)} per portion. ${marginText} Priority locations: ${locationTop.map((item) => item.name).join(', ') || 'see the Locations tab'}. First step: test taste, portion, and price with 15–20 target buyers around ${top?.hotspots[0] ?? top?.name ?? 'the priority location'} before adding fixed costs.`;
}
