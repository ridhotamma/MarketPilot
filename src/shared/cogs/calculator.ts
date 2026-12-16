import type { CogsInput, CogsResult, IngredientBreakdown, PriceLadderRow, ScenarioResult } from '~/shared/types';
import { clamp, roundToNicePrice } from '~/shared/format';
import { calculateIngredientCost } from '~/shared/cogs/units';
import { normalizeCogsInput, totalFixedCosts } from '~/shared/cogs/inputs';

export function computeCogs(rawInput: CogsInput): CogsResult {
  const input = normalizeCogsInput(rawInput);
  const warnings: string[] = [];

  const breakdown: IngredientBreakdown[] = input.ingredients.map((ingredient) => {
    const { cost, warning } = calculateIngredientCost(ingredient);
    return { ...ingredient, costPerPortion: cost, sharePct: 0, ...(warning ? { warning } : {}) };
  });

  const ingredientCost = breakdown.reduce((sum, item) => sum + item.costPerPortion, 0);
  const shareBase = ingredientCost > 0 ? ingredientCost : 1;
  for (const row of breakdown) {
    row.sharePct = ingredientCost > 0 ? (row.costPerPortion / shareBase) * 100 : 0;
    if (row.warning) warnings.push(row.warning);
  }

  const wastageCost = ingredientCost * (input.wastagePct / 100);
  const directCost =
    ingredientCost +
    wastageCost +
    input.packagingCostPerPortion +
    input.laborCostPerPortion +
    input.utilityCostPerPortion +
    input.overheadCostPerPortion;

  const price = input.sellingPrice;
  const feeRate = clamp((input.platformFeePct + input.otherVariablePct) / 100, 0, 0.95);
  const fees = price * feeRate;
  const grossProfit = price - directCost;
  const grossMarginPct = price > 0 ? (grossProfit / price) * 100 : 0;
  const netProfit = price - directCost - fees;
  const netMarginPct = price > 0 ? (netProfit / price) * 100 : 0;
  const foodCostPct = price > 0 ? (ingredientCost / price) * 100 : 0;
  const contribution = price * (1 - feeRate) - directCost;

  const targetMargin = clamp(input.targetMarginPct, 0, 90) / 100;
  const targetDenominator = 1 - feeRate - targetMargin;
  let targetMarginPrice: number;
  if (targetDenominator > 0.02) {
    targetMarginPrice = directCost / targetDenominator;
  } else {
    targetMarginPrice = directCost * 2.5;
    warnings.push('Target margin plus platform fees is too high to solve directly. Lower the target margin or fee percentage.');
  }

  const minMargin = Math.min(0.2, Math.max(0, targetMargin));
  const minDenominator = 1 - feeRate - minMargin;
  const minimumHealthyPrice = minDenominator > 0.02 ? directCost / minDenominator : directCost * 1.4;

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
    const priceAtMargin = denominator > 0.02 ? directCost / denominator : directCost * 2.5;
    const rounded = roundToNicePrice(priceAtMargin);
    return {
      label: `Margin ${margin}%`,
      marginPct: margin,
      price: rounded,
      profitPerPortion: rounded * (1 - feeRate) - directCost,
    };
  });

  const fixedTotal = totalFixedCosts(input.fixedCostsMonthly);
  const breakEvenUnits = contribution > 0 ? fixedTotal / contribution : null;
  const breakEvenRevenue = breakEvenUnits !== null ? breakEvenUnits * price : null;

  const scenarioDefs: { key: ScenarioResult['key']; label: string; units: number }[] = [
    { key: 'conservative', label: 'Conservative', units: input.unitsPerDay.conservative },
    { key: 'base', label: 'Realistic', units: input.unitsPerDay.base },
    { key: 'optimistic', label: 'Optimistic', units: input.unitsPerDay.optimistic },
  ];

  const scenarios: ScenarioResult[] = scenarioDefs.map(({ key, label, units }) => {
    const unitsPerMonth = units * input.operatingDaysPerMonth;
    const revenueMonthly = unitsPerMonth * price;
    const cogsMonthly = unitsPerMonth * directCost;
    const feesMonthly = revenueMonthly * feeRate;
    const profitMonthly = revenueMonthly - cogsMonthly - feesMonthly - fixedTotal;
    return {
      key,
      label,
      unitsPerDay: units,
      unitsPerMonth,
      revenueMonthly,
      cogsMonthly,
      feesMonthly,
      fixedMonthly: fixedTotal,
      profitMonthly,
      profitYearly: profitMonthly * 12,
      netMarginPct: revenueMonthly > 0 ? (profitMonthly / revenueMonthly) * 100 : 0,
    };
  });

  if (input.ingredients.length === 0) warnings.push('No ingredients yet. Add at least one ingredient to calculate COGS.');
  if (ingredientCost <= 0) warnings.push('Ingredient cost is IDR 0. Check portion quantities and pack prices.');
  if (price <= 0) warnings.push('Selling price is not set.');
  if (price > 0 && price < directCost) {
    warnings.push('Selling price is below direct COGS (ingredients + packaging + labor + overhead) before platform fees.');
  } else if (price > 0 && netProfit <= 0) {
    warnings.push('After platform fees and other variable costs, profit per portion is zero or negative.');
  }
  if (price > 0 && contribution <= 0) {
    warnings.push('Contribution margin per portion is not positive, so fixed costs can never be covered.');
  }
  if (input.wastagePct > 12)
    warnings.push('Wastage above 12% is high. Track causes such as leftovers, failed batches, or spills.');
  if (input.platformFeePct + input.otherVariablePct > 30) {
    warnings.push(
      'Total platform fees plus variable costs exceed 30% of the selling price. Consider other channels or a higher price.',
    );
  }
  if (input.targetMarginPct < 15) warnings.push('A target margin below 15% leaves little room for ingredient price increases.');

  const isValid =
    input.ingredients.length > 0 &&
    ingredientCost > 0 &&
    price > 0 &&
    breakdown.every((row) => Number.isFinite(row.costPerPortion));

  return {
    ingredientCostPerPortion: ingredientCost,
    wastageCostPerPortion: wastageCost,
    directCostPerPortion: directCost,
    feesPerPortion: fees,
    totalCostPerPortion: directCost + fees,
    sellingPrice: price,
    grossProfitPerPortion: grossProfit,
    grossMarginPct,
    netProfitPerPortion: netProfit,
    netMarginPct,
    foodCostPct,
    targetMarginPrice,
    recommendedPriceRounded: roundToNicePrice(targetMarginPrice),
    minimumHealthyPrice: roundToNicePrice(minimumHealthyPrice),
    contributionMarginPerPortion: contribution,
    breakEvenUnitsPerMonth: breakEvenUnits,
    breakEvenRevenueMonthly: breakEvenRevenue,
    breakEvenUnitsPerDay: breakEvenUnits !== null ? breakEvenUnits / input.operatingDaysPerMonth : null,
    fixedCostsMonthlyTotal: fixedTotal,
    ingredientBreakdown: breakdown,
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
