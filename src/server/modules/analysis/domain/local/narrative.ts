import type { EconomicsResult, IdeaBrief } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';
import { formatAmount, formatPercent } from '~/shared/format';

export function buildLocalExecutiveSummary(args: {
  brief: IdeaBrief;
  scores: { overall: number; label: string; trend: number; margin: number; location: number };
  pricing: { recommendedPrice: number };
  result: EconomicsResult;
  locationTop: { name: string; raw: { displayName?: string } }[];
  template: BusinessTemplate;
}): string {
  const { brief, scores, pricing, result, locationTop } = args;
  const top = locationTop[0];
  const base = result.scenarios.find((scenario) => scenario.key === 'base');
  const marginText = result.isValid
    ? `Gross margin is ${formatPercent(result.grossMarginPct)} and projected net profit in the realistic scenario is ${base ? `${formatAmount(base.profitMonthly, { compact: true })}/month` : '-'} after fixed costs.`
    : 'The cost structure is not valid yet — complete the cost model in the Pricing & Costs tab.';
  const firstArea = top?.raw.displayName ?? top?.name ?? brief.location;
  return `"${brief.idea}" in ${brief.location} scores ${scores.overall}/100 (${scores.label}). The suggested price is ${formatAmount(pricing.recommendedPrice)} with direct cost of ${formatAmount(result.directCostPerUnit)} per unit. ${marginText} Priority areas: ${locationTop.map((item) => item.name).join(', ') || 'see the Locations tab'}. First step: test the offer, quality, and price with 15–20 target buyers around ${firstArea} before adding fixed costs.`;
}
