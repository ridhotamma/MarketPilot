import type { CogsResult } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { buildCogsInput, computeCogs } from '~/shared/cogs';
import { clamp, formatCurrency, formatPercent, roundToNicePrice } from '~/shared/format';
import type { BaselinePricing, LocalContext } from '~/server/modules/analysis/domain/local/types';

export function computeBaselinePricing(ctx: LocalContext): BaselinePricing {
  const { category, brief } = ctx;
  const draft = structuredClone(category.cogsDraft);
  const targetMarginPct = draft.targetMarginPct ?? category.targetMarginPct;
  const initialPrice = brief.targetPrice && brief.targetPrice > 0 ? brief.targetPrice : category.suggestedPrice;
  const baseInput = buildCogsInput(draft, {
    sellingPrice: initialPrice,
    operatingDaysPerMonth: 26,
    fallbackUnits: category.demand,
    fallbackTargetMarginPct: category.targetMarginPct,
  });
  const baseResult = computeCogs(baseInput);
  const band = category.priceBand.standard;
  const marketPrice = roundToNicePrice(clamp(baseResult.recommendedPriceRounded, band[0], band[1]));
  const recommendedPrice = brief.targetPrice && brief.targetPrice > 0 ? Math.round(brief.targetPrice) : marketPrice;
  return {
    draft,
    baseResult,
    recommendedPrice,
    marketPrice,
    priceMin: roundToNicePrice(band[0]),
    priceMax: roundToNicePrice(band[1]),
    targetMarginPct,
  };
}

export function buildPricingRationale(args: {
  category: CategoryTemplate;
  price: number;
  result: CogsResult;
  targetMarginPct: number;
  min: number;
  max: number;
}): string {
  const { category, price, result, targetMarginPct, min, max } = args;
  const bandNote = `${formatCurrency(min, { compact: true })}–${formatCurrency(max, { compact: true })}`;
  const feePct = price > 0 ? (result.feesPerPortion / price) * 100 : 0;
  return `The ${formatCurrency(price)} price per portion sits inside the standard market range for ${category.shortLabel.toLowerCase()} (${bandNote}). Direct COGS of ${formatCurrency(result.directCostPerPortion)} per portion gives a gross profit of ${formatCurrency(result.grossProfitPerPortion)} (${formatPercent(result.grossMarginPct)}) and a net profit of ${formatCurrency(result.netProfitPerPortion)} (${formatPercent(result.netMarginPct)}) after estimated platform and variable fees of ${formatPercent(feePct, 0)}. To reach a ${targetMarginPct}% target margin after fees, the price would need to be about ${formatCurrency(result.recommendedPriceRounded)}. Break-even is ${result.breakEvenUnitsPerDay !== null ? `${Math.ceil(result.breakEvenUnitsPerDay)} portions/day` : 'not reachable with this cost structure'} with fixed costs of ${formatCurrency(result.fixedCostsMonthlyTotal, { compact: true })}/month.`;
}
