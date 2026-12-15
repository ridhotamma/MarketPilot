import type { CogsDraft, CogsInput, FixedCosts, Ingredient, UnitsPerDay } from '~/shared/types';
import { clamp, toNumber } from '~/shared/format';

export const DEFAULT_FIXED_COSTS: FixedCosts = {
  rent: 1_500_000,
  salaries: 1_500_000,
  utilities: 700_000,
  equipmentDepreciation: 350_000,
  marketing: 300_000,
  other: 250_000,
};

export const DEFAULT_UNITS_PER_DAY: UnitsPerDay = { conservative: 15, base: 30, optimistic: 50 };

export function nonNegative(value: unknown, fallback: number, max = 1_000_000_000_000): number {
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
