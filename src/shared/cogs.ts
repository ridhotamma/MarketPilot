import type {
  CogsDraft,
  CogsInput,
  CogsResult,
  FixedCosts,
  Ingredient,
  IngredientBreakdown,
  PriceLadderRow,
  ScenarioResult,
  UnitsPerDay,
} from '~/shared/types';
import { clamp, roundToNicePrice, toNumber } from '~/shared/format';

/* -------------------------------------------------------------------------- */
/* Unit conversion                                                            */
/* -------------------------------------------------------------------------- */

const UNIT_ALIASES: Record<string, string> = {
  g: 'g', gram: 'g', grams: 'g', gr: 'g',
  kg: 'kg', kilo: 'kg', kilogram: 'kg', kilograms: 'kg',
  ons: 'ons', mg: 'mg',
  ml: 'ml', milliliter: 'ml', mililiter: 'ml', cc: 'ml',
  l: 'l', liter: 'l', litre: 'l', liters: 'l',
  pcs: 'pcs', pc: 'pcs', piece: 'pcs', pieces: 'pcs', buah: 'pcs', biji: 'pcs', butir: 'pcs',
  potong: 'pcs', lembar: 'pcs', ekor: 'pcs', porsi: 'pcs', portion: 'pcs', set: 'pcs',
  pak: 'pcs', pack: 'pcs', bks: 'pcs', bungkus: 'pcs', cup: 'pcs', gelas: 'pcs', botol: 'pcs',
  bottle: 'pcs', kotak: 'pcs', box: 'pcs', slice: 'pcs', sachet: 'pcs', roll: 'pcs', sheet: 'pcs',
  sheets: 'pcs', clove: 'pcs', cloves: 'pcs',
};

type UnitDimension = 'mass' | 'volume' | 'count';

const UNIT_INFO: Record<string, { dimension: UnitDimension; toBase: number }> = {
  mg: { dimension: 'mass', toBase: 0.001 },
  g: { dimension: 'mass', toBase: 1 },
  ons: { dimension: 'mass', toBase: 100 },
  kg: { dimension: 'mass', toBase: 1000 },
  ml: { dimension: 'volume', toBase: 1 },
  l: { dimension: 'volume', toBase: 1000 },
  pcs: { dimension: 'count', toBase: 1 },
};

export function normalizeUnit(unit: string): string | null {
  const key = String(unit ?? '').trim().toLowerCase();
  return UNIT_ALIASES[key] ?? null;
}

/**
 * How many `toUnit` are contained in one `fromUnit`.
 * Example: 1 kg = 1000 g, so 130 g of a 1 kg pack is 0.13 kg. Null if incompatible.
 */
export function conversionFactor(fromUnit: string, toUnit: string): number | null {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!from || !to) {
    return String(fromUnit ?? '').trim().toLowerCase() === String(toUnit ?? '').trim().toLowerCase() ? 1 : null;
  }
  const a = UNIT_INFO[from];
  const b = UNIT_INFO[to];
  if (!a || !b) return null;
  if (a.dimension !== b.dimension) return null;
  return a.toBase / b.toBase;
}

/** Cost of one ingredient line for a single portion. */
export function calculateIngredientCost(ingredient: Ingredient): { cost: number; warning?: string } {
  const qty = Math.max(0, toNumber(ingredient.qtyPerPortion));
  const packPrice = Math.max(0, toNumber(ingredient.packPrice));
  const packSize = toNumber(ingredient.packSize);
  if (packSize <= 0) {
    return { cost: 0, warning: `Pack size for "${ingredient.name || 'ingredient'}" must be greater than 0.` };
  }
  if (qty <= 0) return { cost: 0 };

  const factor = conversionFactor(ingredient.unit, ingredient.packUnit);
  if (factor !== null) {
    return { cost: (packPrice * qty * factor) / packSize };
  }
  return {
    cost: (packPrice * qty) / packSize,
    warning: `Unit "${ingredient.unit}" does not match pack unit "${ingredient.packUnit}" for "${ingredient.name}". Calculation assumed the same unit.`,
  };
}

/* -------------------------------------------------------------------------- */
/* Defaults & builders                                                        */
/* -------------------------------------------------------------------------- */

export const DEFAULT_FIXED_COSTS: FixedCosts = {
  rent: 1_500_000,
  salaries: 1_500_000,
  utilities: 700_000,
  equipmentDepreciation: 350_000,
  marketing: 300_000,
  other: 250_000,
};

export const DEFAULT_UNITS_PER_DAY: UnitsPerDay = { conservative: 15, base: 30, optimistic: 50 };

function nonNegative(value: unknown, fallback: number, max = 1_000_000_000_000): number {
  return clamp(toNumber(value, fallback), 0, max);
}

export function totalFixedCosts(fixed: FixedCosts): number {
  return (
    nonNegative(fixed.rent, 0) +
    nonNegative(fixed.salaries, 0) +
    nonNegative(fixed.utilities, 0) +
    nonNegative(fixed.equipmentDepreciation, 0) +
    nonNegative(fixed.marketing, 0) +
    nonNegative(fixed.other, 0)
  );
}

export function sanitizeIngredients(ingredients: Ingredient[] | undefined): Ingredient[] {
  if (!Array.isArray(ingredients)) return [];
  return ingredients.slice(0, 40).map((item, index) => ({
    id: typeof item?.id === 'string' && item.id ? item.id : `ingredient-${index + 1}`,
    name: typeof item?.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 80) : `Ingredient ${index + 1}`,
    qtyPerPortion: nonNegative(item?.qtyPerPortion, 0, 1_000_000),
    unit: typeof item?.unit === 'string' && item.unit ? item.unit.slice(0, 24) : 'gram',
    packPrice: nonNegative(item?.packPrice, 0, 1_000_000_000),
    packSize: nonNegative(item?.packSize, 1, 1_000_000) || 1,
    packUnit: typeof item?.packUnit === 'string' && item.packUnit ? item.packUnit.slice(0, 24) : 'pcs',
  }));
}

export interface BuildCogsOptions {
  sellingPrice?: number;
  targetMarginPct?: number;
  fallbackPrice?: number;
  fallbackTargetMarginPct?: number;
  fallbackUnits?: UnitsPerDay;
  operatingDaysPerMonth?: number;
}

export function buildCogsInput(draft: CogsDraft, options: BuildCogsOptions = {}): CogsInput {
  const targetMarginPct = clamp(toNumber(draft.targetMarginPct, options.fallbackTargetMarginPct ?? 35), 0, 85);
  const fallbackUnits = options.fallbackUnits ?? DEFAULT_UNITS_PER_DAY;
  const fixed = draft.fixedCostsMonthly ?? {};
  const units = draft.unitsPerDay ?? {};
  return {
    ingredients: sanitizeIngredients(draft.ingredients),
    packagingCostPerPortion: nonNegative(draft.packagingCostPerPortion, 0),
    laborCostPerPortion: nonNegative(draft.laborCostPerPortion, 0),
    utilityCostPerPortion: nonNegative(draft.utilityCostPerPortion, 0),
    overheadCostPerPortion: nonNegative(draft.overheadCostPerPortion, 0),
    wastagePct: clamp(nonNegative(draft.wastagePct, 0), 0, 50),
    platformFeePct: clamp(nonNegative(draft.platformFeePct, 0), 0, 60),
    otherVariablePct: clamp(nonNegative(draft.otherVariablePct, 0), 0, 40),
    fixedCostsMonthly: {
      rent: nonNegative(fixed.rent, DEFAULT_FIXED_COSTS.rent),
      salaries: nonNegative(fixed.salaries, DEFAULT_FIXED_COSTS.salaries),
      utilities: nonNegative(fixed.utilities, DEFAULT_FIXED_COSTS.utilities),
      equipmentDepreciation: nonNegative(fixed.equipmentDepreciation, DEFAULT_FIXED_COSTS.equipmentDepreciation),
      marketing: nonNegative(fixed.marketing, DEFAULT_FIXED_COSTS.marketing),
      other: nonNegative(fixed.other, DEFAULT_FIXED_COSTS.other),
    },
    sellingPrice: nonNegative(options.sellingPrice ?? options.fallbackPrice ?? 0, 0),
    targetMarginPct,
    unitsPerDay: {
      conservative: clamp(nonNegative(units.conservative, fallbackUnits.conservative), 0, 10_000),
      base: clamp(nonNegative(units.base, fallbackUnits.base), 0, 10_000),
      optimistic: clamp(nonNegative(units.optimistic, fallbackUnits.optimistic), 0, 10_000),
    },
    operatingDaysPerMonth: clamp(Math.round(nonNegative(options.operatingDaysPerMonth, 26) || 26), 1, 31),
  };
}

/** Make any live-edited input safe to compute with. */
export function normalizeCogsInput(input: CogsInput): CogsInput {
  return {
    ingredients: sanitizeIngredients(input.ingredients),
    packagingCostPerPortion: nonNegative(input.packagingCostPerPortion, 0),
    laborCostPerPortion: nonNegative(input.laborCostPerPortion, 0),
    utilityCostPerPortion: nonNegative(input.utilityCostPerPortion, 0),
    overheadCostPerPortion: nonNegative(input.overheadCostPerPortion, 0),
    wastagePct: clamp(nonNegative(input.wastagePct, 0), 0, 90),
    platformFeePct: clamp(nonNegative(input.platformFeePct, 0), 0, 95),
    otherVariablePct: clamp(nonNegative(input.otherVariablePct, 0), 0, 90),
    fixedCostsMonthly: {
      rent: nonNegative(input.fixedCostsMonthly?.rent, 0),
      salaries: nonNegative(input.fixedCostsMonthly?.salaries, 0),
      utilities: nonNegative(input.fixedCostsMonthly?.utilities, 0),
      equipmentDepreciation: nonNegative(input.fixedCostsMonthly?.equipmentDepreciation, 0),
      marketing: nonNegative(input.fixedCostsMonthly?.marketing, 0),
      other: nonNegative(input.fixedCostsMonthly?.other, 0),
    },
    sellingPrice: nonNegative(input.sellingPrice, 0),
    targetMarginPct: clamp(nonNegative(input.targetMarginPct, 35), 0, 90),
    unitsPerDay: {
      conservative: clamp(nonNegative(input.unitsPerDay?.conservative, 0), 0, 1_000_000),
      base: clamp(nonNegative(input.unitsPerDay?.base, 0), 0, 1_000_000),
      optimistic: clamp(nonNegative(input.unitsPerDay?.optimistic, 0), 0, 1_000_000),
    },
    operatingDaysPerMonth: clamp(Math.round(nonNegative(input.operatingDaysPerMonth, 26) || 26), 1, 31),
  };
}

/* -------------------------------------------------------------------------- */
/* Calculator                                                                 */
/* -------------------------------------------------------------------------- */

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

  const ladderMargins = [...new Set([
    clamp(Math.round(input.targetMarginPct - 10), 5, 80),
    clamp(Math.round(input.targetMarginPct), 5, 85),
    clamp(Math.round(input.targetMarginPct + 10), 10, 88),
  ])].sort((a, b) => a - b);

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
  if (input.wastagePct > 12) warnings.push('Wastage above 12% is high. Track causes such as leftovers, failed batches, or spills.');
  if (input.platformFeePct + input.otherVariablePct > 30) {
    warnings.push('Total platform fees plus variable costs exceed 30% of the selling price. Consider other channels or a higher price.');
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
