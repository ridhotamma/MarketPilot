import type { EconomicsResult } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';
import { buildCostModelInput, computeEconomics } from '~/shared/economics';
import { clamp, formatAmount, formatPercent, roundToNicePrice } from '~/shared/format';
import type { BaselinePricing, LocalContext } from '~/server/modules/analysis/domain/local/types';

export function computeBaselinePricing(ctx: LocalContext): BaselinePricing {
  const { template, brief } = ctx;
  const draft = structuredClone(template.costModelDraft);
  const targetMarginPct = draft.targetMarginPct ?? template.targetMarginPct;
  const initialPrice = brief.targetPrice && brief.targetPrice > 0 ? brief.targetPrice : template.suggestedPrice;
  const baseInput = buildCostModelInput(draft, {
    sellingPrice: initialPrice,
    operatingDaysPerMonth: 26,
    fallbackUnits: template.demand,
    fallbackTargetMarginPct: template.targetMarginPct,
  });
  const baseResult = computeEconomics(baseInput);
  const band = template.priceBand.standard;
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
  template: BusinessTemplate;
  price: number;
  result: EconomicsResult;
  targetMarginPct: number;
  min: number;
  max: number;
}): string {
  const { template, price, result, targetMarginPct, min, max } = args;
  const bandNote = `${formatAmount(min, { compact: true })}–${formatAmount(max, { compact: true })}`;
  const feePct = price > 0 ? (result.feesPerUnit / price) * 100 : 0;
  return `The ${formatAmount(price)} price per unit sits inside the standard market range for ${template.shortLabel.toLowerCase()} (${bandNote}). Direct cost of ${formatAmount(result.directCostPerUnit)} per unit gives a gross profit of ${formatAmount(result.grossProfitPerUnit)} (${formatPercent(result.grossMarginPct)}) and a net profit of ${formatAmount(result.netProfitPerUnit)} (${formatPercent(result.netMarginPct)}) after estimated fees and variable costs of ${formatPercent(feePct, 0)}. To reach a ${targetMarginPct}% target margin after fees, the price would need to be about ${formatAmount(result.recommendedPriceRounded)}. Break-even is ${result.breakEvenUnitsPerDay !== null ? `${Math.ceil(result.breakEvenUnitsPerDay)} units/day` : 'not reachable with this cost structure'} with fixed costs of ${formatAmount(result.fixedCostsMonthlyTotal, { compact: true })}/month.`;
}
