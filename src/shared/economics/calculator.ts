import type { CostBreakdownItem, CostModelInput, EconomicsResult, PriceLadderRow, ScenarioResult } from '~/shared/types';
import { clamp, roundToNicePrice } from '~/shared/format';
import { calculateCostItemCost } from '~/shared/economics/units';
import { normalizeCostModelInput, totalFixedCosts } from '~/shared/economics/inputs';

export function computeEconomics(rawInput: CostModelInput): EconomicsResult {
  const input = normalizeCostModelInput(rawInput);
  const warnings: string[] = [];

  const breakdown: CostBreakdownItem[] = input.costItems.map((item) => {
    const { cost, warning } = calculateCostItemCost(item);
    return { ...item, costPerUnit: cost, sharePct: 0, ...(warning ? { warning } : {}) };
  });

  const variableCostPerUnit = breakdown.reduce((sum, item) => sum + item.costPerUnit, 0);
  const shareBase = variableCostPerUnit > 0 ? variableCostPerUnit : 1;
  for (const row of breakdown) {
    row.sharePct = variableCostPerUnit > 0 ? (row.costPerUnit / shareBase) * 100 : 0;
    if (row.warning) warnings.push(row.warning);
  }

  const wastageCostPerUnit = variableCostPerUnit * (input.wastagePct / 100);
  const directCostPerUnit =
    variableCostPerUnit +
    wastageCostPerUnit +
    input.packagingCostPerUnit +
    input.laborCostPerUnit +
    input.utilityCostPerUnit +
    input.overheadCostPerUnit;

  const price = input.sellingPrice;
  const feeRate = clamp((input.platformFeePct + input.otherVariablePct) / 100, 0, 0.95);
  const feesPerUnit = price * feeRate;
  const grossProfitPerUnit = price - directCostPerUnit;
  const grossMarginPct = price > 0 ? (grossProfitPerUnit / price) * 100 : 0;
  const netProfitPerUnit = price - directCostPerUnit - feesPerUnit;
  const netMarginPct = price > 0 ? (netProfitPerUnit / price) * 100 : 0;
  const variableCostPct = price > 0 ? (variableCostPerUnit / price) * 100 : 0;
  const contributionMarginPerUnit = price * (1 - feeRate) - directCostPerUnit;

  const targetMargin = clamp(input.targetMarginPct, 0, 90) / 100;
  const targetDenominator = 1 - feeRate - targetMargin;
  let targetMarginPrice: number;
  if (targetDenominator > 0.02) {
    targetMarginPrice = directCostPerUnit / targetDenominator;
  } else {
    targetMarginPrice = directCostPerUnit * 2.5;
    warnings.push('Target margin plus platform fees is too high to solve directly. Lower the target margin or fee percentage.');
  }

  const minMargin = Math.min(0.2, Math.max(0, targetMargin));
  const minDenominator = 1 - feeRate - minMargin;
  const minimumHealthyPrice = minDenominator > 0.02 ? directCostPerUnit / minDenominator : directCostPerUnit * 1.4;

  const ladderMargins = [
    ...new Set([
      clamp(Math.round(input.targetMarginPct - 10), 5, 80),
      clamp(Math.round(input.targetMarginPct), 5, 85),
      clamp(Math.round(input.targetMarginPct + 10), 10, 88),
    ]),
  ].sort((a, b) => a - b);

  const priceLadder: PriceLadderRow[] = ladderMargins.map((margin) => {
    const rate = margin / 100;
    const denominator = 1 - feeRate - rate;
    const priceAtMargin = denominator > 0.02 ? directCostPerUnit / denominator : directCostPerUnit * 2.5;
    const rounded = roundToNicePrice(priceAtMargin);
    return {
      label: `Margin ${margin}%`,
      marginPct: margin,
      price: rounded,
      profitPerUnit: rounded * (1 - feeRate) - directCostPerUnit,
    };
  });

  const fixedTotal = totalFixedCosts(input.fixedCostsMonthly);
  const breakEvenUnits = contributionMarginPerUnit > 0 ? fixedTotal / contributionMarginPerUnit : null;
  const breakEvenRevenue = breakEvenUnits !== null ? breakEvenUnits * price : null;

  const scenarioDefs: { key: ScenarioResult['key']; label: string; units: number }[] = [
    { key: 'conservative', label: 'Conservative', units: input.unitsPerDay.conservative },
    { key: 'base', label: 'Realistic', units: input.unitsPerDay.base },
    { key: 'optimistic', label: 'Optimistic', units: input.unitsPerDay.optimistic },
  ];

  const scenarios: ScenarioResult[] = scenarioDefs.map(({ key, label, units }) => {
    const unitsPerMonth = units * input.operatingDaysPerMonth;
    const revenueMonthly = unitsPerMonth * price;
    const directCostsMonthly = unitsPerMonth * directCostPerUnit;
    const feesMonthly = revenueMonthly * feeRate;
    const profitMonthly = revenueMonthly - directCostsMonthly - feesMonthly - fixedTotal;
    return {
      key,
      label,
      unitsPerDay: units,
      unitsPerMonth,
      revenueMonthly,
      directCostsMonthly,
      feesMonthly,
      fixedMonthly: fixedTotal,
      profitMonthly,
      profitYearly: profitMonthly * 12,
      netMarginPct: revenueMonthly > 0 ? (profitMonthly / revenueMonthly) * 100 : 0,
    };
  });

  if (input.costItems.length === 0) warnings.push('No cost items yet. Add at least one cost item to calculate unit economics.');
  if (variableCostPerUnit <= 0) warnings.push('Cost item total is 0. Check quantities per unit and pack prices.');
  if (price <= 0) warnings.push('Selling price is not set.');
  if (price > 0 && price < directCostPerUnit) {
    warnings.push(
      'Selling price is below direct cost per unit (cost items + wastage + packaging + labor + overhead) before fees.',
    );
  } else if (price > 0 && netProfitPerUnit <= 0) {
    warnings.push('After fees and other variable costs, profit per unit is zero or negative.');
  }
  if (price > 0 && contributionMarginPerUnit <= 0) {
    warnings.push('Contribution margin per unit is not positive, so fixed costs can never be covered.');
  }
  if (input.wastagePct > 12)
    warnings.push('Wastage above 12% is high. Track causes such as leftovers, failed batches, or spoilage.');
  if (input.platformFeePct + input.otherVariablePct > 30) {
    warnings.push(
      'Total platform fees plus variable costs exceed 30% of the selling price. Consider other channels or a higher price.',
    );
  }
  if (input.targetMarginPct < 15) warnings.push('A target margin below 15% leaves little room for cost increases.');

  const isValid =
    input.costItems.length > 0 &&
    variableCostPerUnit > 0 &&
    price > 0 &&
    breakdown.every((row) => Number.isFinite(row.costPerUnit));

  return {
    variableCostPerUnit,
    wastageCostPerUnit,
    directCostPerUnit,
    feesPerUnit,
    totalCostPerUnit: directCostPerUnit + feesPerUnit,
    sellingPrice: price,
    grossProfitPerUnit,
    grossMarginPct,
    netProfitPerUnit,
    netMarginPct,
    variableCostPct,
    targetMarginPrice,
    recommendedPriceRounded: roundToNicePrice(targetMarginPrice),
    minimumHealthyPrice: roundToNicePrice(minimumHealthyPrice),
    contributionMarginPerUnit,
    breakEvenUnitsPerMonth: breakEvenUnits,
    breakEvenRevenueMonthly: breakEvenRevenue,
    breakEvenUnitsPerDay: breakEvenUnits !== null ? breakEvenUnits / input.operatingDaysPerMonth : null,
    fixedCostsMonthlyTotal: fixedTotal,
    costBreakdown: breakdown,
    priceLadder,
    scenarios,
    warnings,
    isValid,
  };
}

/** Margin score 0–100 used in the overall opportunity score. */
export function marginScoreFromGrossMargin(grossMarginPct: number): number {
  return clamp(Math.round(grossMarginPct * 1.6), 0, 100);
}
