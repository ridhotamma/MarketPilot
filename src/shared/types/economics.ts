/** Cost model, pricing, break-even, and scenario types. */

export interface CostItem {
  id: string;
  name: string;
  qtyPerUnit: number;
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

export interface CostModelInput {
  costItems: CostItem[];
  packagingCostPerUnit: number;
  laborCostPerUnit: number;
  utilityCostPerUnit: number;
  overheadCostPerUnit: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  fixedCostsMonthly: FixedCosts;
  sellingPrice: number;
  targetMarginPct: number;
  unitsPerDay: UnitsPerDay;
  operatingDaysPerMonth: number;
}

/** Editable cost draft: produced by a business template or refined by AI. */
export interface CostModelDraft {
  categoryLabel?: string;
  costItems: CostItem[];
  packagingCostPerUnit: number;
  laborCostPerUnit: number;
  utilityCostPerUnit: number;
  overheadCostPerUnit: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  targetMarginPct?: number;
  fixedCostsMonthly?: Partial<FixedCosts>;
  unitsPerDay?: Partial<UnitsPerDay>;
  notes?: string;
  assumptions?: string[];
}

export interface CostBreakdownItem extends CostItem {
  costPerUnit: number;
  sharePct: number;
  warning?: string;
}

export interface PriceLadderRow {
  label: string;
  marginPct: number;
  price: number;
  profitPerUnit: number;
}

export type ScenarioKey = 'conservative' | 'base' | 'optimistic';

export interface ScenarioResult {
  key: ScenarioKey;
  label: string;
  unitsPerDay: number;
  unitsPerMonth: number;
  revenueMonthly: number;
  directCostsMonthly: number;
  feesMonthly: number;
  fixedMonthly: number;
  profitMonthly: number;
  profitYearly: number;
  netMarginPct: number;
}

export interface EconomicsResult {
  variableCostPerUnit: number;
  wastageCostPerUnit: number;
  directCostPerUnit: number;
  feesPerUnit: number;
  totalCostPerUnit: number;
  sellingPrice: number;
  grossProfitPerUnit: number;
  grossMarginPct: number;
  netProfitPerUnit: number;
  netMarginPct: number;
  variableCostPct: number;
  targetMarginPrice: number;
  recommendedPriceRounded: number;
  minimumHealthyPrice: number;
  contributionMarginPerUnit: number;
  breakEvenUnitsPerMonth: number | null;
  breakEvenRevenueMonthly: number | null;
  breakEvenUnitsPerDay: number | null;
  fixedCostsMonthlyTotal: number;
  costBreakdown: CostBreakdownItem[];
  priceLadder: PriceLadderRow[];
  scenarios: ScenarioResult[];
  warnings: string[];
  isValid: boolean;
}
