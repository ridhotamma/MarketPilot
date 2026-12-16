import type { AiAnalysis, CostModelDraft } from '~/shared/types';
import { formatAmount, formatDate } from '~/shared/format';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';
import { computeBaselinePricing } from '~/server/modules/analysis/domain/local/pricing';
import { localTrend } from '~/server/modules/analysis/domain/local/trend';
import { localBuyers } from '~/server/modules/analysis/domain/local/buyers';
import { localPositioning } from '~/server/modules/analysis/domain/local/positioning';
import { localFinancialNotes } from '~/server/modules/analysis/domain/local/financial';
import { localValidation } from '~/server/modules/analysis/domain/local/validation';

export function localPricing(
  ctx: LocalContext,
  pricing: ReturnType<typeof computeBaselinePricing>,
): NonNullable<AiAnalysis['pricing']> {
  const { template, brief } = ctx;
  const band = template.priceBand;
  const bundles = template.offerIdeas
    .filter((item) => /bundl|combo|pack|subscription|plan|package|add-on|set|membership/i.test(`${item.role ?? ''} ${item.name}`))
    .map((item) => `${item.name}${item.price ? ` (${formatAmount(item.price)})` : ''}`)
    .slice(0, 4);
  return {
    strategy:
      brief.targetPrice && brief.targetPrice > 0
        ? 'User target price checked against unit economics and template benchmarks'
        : 'Cost-plus pricing anchored to template benchmarks (mid-market)',
    recommendedPrice: pricing.recommendedPrice,
    priceMin: pricing.priceMin,
    priceMax: pricing.priceMax,
    rationale: '',
    psychologicalPrice: pricing.recommendedPrice,
    bundleIdeas:
      bundles.length > 0
        ? bundles
        : ['Core offer + complementary add-on', 'Starter package for first-time buyers', 'Recurring plan for repeat customers'],
    competitorBandNote: `Reference price ranges for ${template.label} in ${brief.location} (planning estimate): budget ${formatAmount(band.budget[0], { compact: true })}–${formatAmount(band.budget[1], { compact: true })}, standard ${formatAmount(band.standard[0], { compact: true })}–${formatAmount(band.standard[1], { compact: true })}, premium ${formatAmount(band.premium[0], { compact: true })}–${formatAmount(band.premium[1], { compact: true })}. Validate by checking 5–10 comparable providers locally.`,
  };
}

export function localCostModelDraft(ctx: LocalContext): CostModelDraft {
  return structuredClone(ctx.template.costModelDraft);
}

export function localHeuristicAnalysis(ctx: LocalContext): AiAnalysis {
  const baseline = computeBaselinePricing(ctx);
  const sourceInsights = ctx.research.signals.slice(0, 4).map((signal) => ({
    sourceId: signal.id,
    insight: `${signal.sourceName} (${signal.publishedAt ? formatDate(signal.publishedAt) : 'undated'}): "${signal.title.slice(0, 120)}". ${signal.snippet ? `${signal.snippet.slice(0, 140)}` : 'Use as market context; verify details at the original source.'}`,
  }));

  const dataGaps: string[] = [
    'Cost prices are planning estimates; verify with local suppliers or providers before committing.',
    'No actual sales data or primary customer research yet; demand figures are scenarios that must be tested.',
  ];
  if (ctx.research.signals.length === 0)
    dataGaps.push(
      'No matching news or trend signals were found; the trend analysis relies on location observations and template benchmarks.',
    );
  if (ctx.location.osmStatus === 'fallback')
    dataGaps.push('OpenStreetMap observations were unavailable; location scores use a neutral baseline.');
  dataGaps.push(
    'Social content (TikTok, Instagram, X, Google Maps) is not scraped automatically; add manual signals if you have relevant findings.',
  );

  return {
    trend: localTrend(ctx),
    buyers: localBuyers(ctx, baseline.recommendedPrice),
    positioning: localPositioning(ctx),
    pricing: localPricing(ctx, baseline),
    costModelDraft: localCostModelDraft(ctx),
    location: { topAreas: [], strategyNote: '', channelFit: '' },
    financialNotes: localFinancialNotes(baseline),
    validation: localValidation(ctx, baseline),
    sourceInsights,
    confidence: ctx.research.signals.length >= 8 ? 'medium' : 'low',
    dataGaps,
    executiveSummary: '',
  };
}
