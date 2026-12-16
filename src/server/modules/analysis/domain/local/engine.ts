import type { AiAnalysis, CogsDraft } from '~/shared/types';
import { formatCurrency, formatDate } from '~/shared/format';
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
  const { category, brief } = ctx;
  const band = category.priceBand;
  const bundles = category.menuIdeas
    .filter((item) => /bundl|paket|combo|platter|pack|subscription|souvenir|catering/i.test(`${item.role ?? ''} ${item.name}`))
    .map((item) => `${item.name}${item.price ? ` (${formatCurrency(item.price)})` : ''}`)
    .slice(0, 4);
  return {
    strategy:
      brief.targetPrice && brief.targetPrice > 0
        ? 'User target price checked against COGS and market benchmarks'
        : 'Cost-plus pricing anchored to market benchmarks (mid-market)',
    recommendedPrice: pricing.recommendedPrice,
    priceMin: pricing.priceMin,
    priceMax: pricing.priceMax,
    rationale: '',
    psychologicalPrice: pricing.recommendedPrice,
    bundleIdeas:
      bundles.length > 0 ? bundles : ['Main + drink combo', 'Jumbo portion / topping upgrade', 'Sharing bundle for 2–4 people'],
    competitorBandNote: `Market price ranges for ${category.label} in Bandung (editorial estimate): budget ${formatCurrency(band.budget[0], { compact: true })}–${formatCurrency(band.budget[1], { compact: true })}, standard ${formatCurrency(band.standard[0], { compact: true })}–${formatCurrency(band.standard[1], { compact: true })}, premium ${formatCurrency(band.premium[0], { compact: true })}–${formatCurrency(band.premium[1], { compact: true })}. Validate by checking 5–10 competitors within 1–2 km.`,
  };
}

export function localCogsDraft(ctx: LocalContext): CogsDraft {
  return structuredClone(ctx.category.cogsDraft);
}

export function localHeuristicAnalysis(ctx: LocalContext): AiAnalysis {
  const baseline = computeBaselinePricing(ctx);
  const sourceInsights = ctx.research.signals.slice(0, 4).map((signal) => ({
    sourceId: signal.id,
    insight: `${signal.sourceName} (${signal.publishedAt ? formatDate(signal.publishedAt) : 'undated'}): "${signal.title.slice(0, 120)}". ${signal.snippet ? `${signal.snippet.slice(0, 140)}` : 'Use as market context; verify details at the original source.'}`,
  }));

  const dataGaps: string[] = [
    'Ingredient prices are estimates at Bandung market levels; verify with markets or suppliers before production.',
    'No actual sales data or primary customer research yet; demand figures are scenarios that must be tested.',
  ];
  if (ctx.research.signals.length === 0)
    dataGaps.push('No matching news or trend signals were found; the trend analysis relies on category and district data.');
  if (ctx.research.poiStatus === 'fallback')
    dataGaps.push('OpenStreetMap POI data was unavailable; culinary density uses editorial indices.');
  dataGaps.push(
    'Social content (TikTok, Instagram, X, Google Maps) is not scraped automatically; add manual signals if you have relevant findings.',
  );

  return {
    trend: localTrend(ctx),
    buyers: localBuyers(ctx, baseline.recommendedPrice),
    positioning: localPositioning(ctx),
    pricing: localPricing(ctx, baseline),
    cogsDraft: localCogsDraft(ctx),
    location: { topDistricts: [], strategyNote: '', channelFit: '' },
    financialNotes: localFinancialNotes(baseline),
    validation: localValidation(ctx, baseline),
    sourceInsights,
    confidence: ctx.research.signals.length >= 8 ? 'medium' : 'low',
    dataGaps,
    executiveSummary: '',
  };
}

/** Narrative fallback that depends on final calculated numbers. */
