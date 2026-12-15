/** COGS, pricing, break-even, and scenario types. */

export interface Ingredient {
  id: string;
  name: string;
  qtyPerPortion: number;
  unit: string;
  packPrice: number;
  packSize: number;
  packUnit: string;
}

export interface FixedCosts {
  rent: number;
  salaries: number;
  utilities: number;
  equipmentDepreciation: number;
  marketing: number;
  other: number;
}

export interface UnitsPerDay {
  conservative: number;
  base: number;
  optimistic: number;
}

export interface CogsInput {
  ingredients: Ingredient[];
  packagingCostPerPortion: number;
  laborCostPerPortion: number;
  utilityCostPerPortion: number;
  overheadCostPerPortion: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  fixedCostsMonthly: FixedCosts;
  sellingPrice: number;
  targetMarginPct: number;
  unitsPerDay: UnitsPerDay;
  operatingDaysPerMonth: number;
}

/** Editable cost draft: produced by the category template or refined by AI. */
export interface CogsDraft {
  categoryLabel?: string;
  ingredients: Ingredient[];
  packagingCostPerPortion: number;
  laborCostPerPortion: number;
  utilityCostPerPortion: number;
  overheadCostPerPortion: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  targetMarginPct?: number;
  fixedCostsMonthly?: Partial<FixedCosts>;
  unitsPerDay?: Partial<UnitsPerDay>;
  notes?: string;
  assumptions?: string[];
}

export interface IngredientBreakdown extends Ingredient {
  costPerPortion: number;
  sharePct: number;
  warning?: string;
}

export interface PriceLadderRow {
  label: string;
  marginPct: number;
  price: number;
  profitPerPortion: number;
}

export type ScenarioKey = 'conservative' | 'base' | 'optimistic';

export interface ScenarioResult {
  key: ScenarioKey;
  label: string;
  unitsPerDay: number;
  unitsPerMonth: number;
  revenueMonthly: number;
  cogsMonthly: number;
  feesMonthly: number;
  fixedMonthly: number;
  profitMonthly: number;
  profitYearly: number;
  netMarginPct: number;
}

export interface CogsResult {
  ingredientCostPerPortion: number;
  wastageCostPerPortion: number;
  directCostPerPortion: number;
  feesPerPortion: number;
  totalCostPerPortion: number;
  sellingPrice: number;
  grossProfitPerPortion: number;
  grossMarginPct: number;
  netProfitPerPortion: number;
  netMarginPct: number;
  foodCostPct: number;
  targetMarginPrice: number;
  recommendedPriceRounded: number;
  minimumHealthyPrice: number;
  contributionMarginPerPortion: number;
  breakEvenUnitsPerMonth: number | null;
  breakEvenRevenueMonthly: number | null;
  breakEvenUnitsPerDay: number | null;
  fixedCostsMonthlyTotal: number;
  ingredientBreakdown: IngredientBreakdown[];
  priceLadder: PriceLadderRow[];
  scenarios: ScenarioResult[];
  warnings: string[];
  isValid: boolean;
}

/* -------------------------------------------------------------------------- */
