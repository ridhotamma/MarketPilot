import type { CogsDraft, FixedCosts, Ingredient, Persona, UnitsPerDay } from '~/shared/types';

/** Shared builders used by every category playbook. */

type IngredientRow = [name: string, qtyPerPortion: number, unit: string, packPrice: number, packSize: number, packUnit: string];

export function ingredients(rows: IngredientRow[]): Ingredient[] {
  return rows.map((row, index) => ({
    id: `ingredient-${index + 1}`,
    name: row[0],
    qtyPerPortion: row[1],
    unit: row[2],
    packPrice: row[3],
    packSize: row[4],
    packUnit: row[5],
  }));
}

export function persona(
  name: string,
  segment: string,
  ageRange: string,
  description: string,
  needs: string[],
  buyingTriggers: string[],
  priceSensitivity: Persona['priceSensitivity'],
  whereToFind: string[],
  estimatedSharePct: number,
): Persona {
  return { name, segment, ageRange, description, needs, buyingTriggers, priceSensitivity, whereToFind, estimatedSharePct };
}

export const DEFAULT_FIXED_COSTS: FixedCosts = {
  rent: 1_500_000,
  salaries: 1_500_000,
  utilities: 700_000,
  equipmentDepreciation: 350_000,
  marketing: 300_000,
  other: 250_000,
};

interface DraftOptions {
  ingredients: Ingredient[];
  packaging: number;
  labor: number;
  utility: number;
  overhead: number;
  wastagePct: number;
  platformFeePct: number;
  otherVariablePct: number;
  targetMarginPct: number;
  units: UnitsPerDay;
  notes: string;
  assumptions: string[];
}

export function makeDraft(options: DraftOptions): CogsDraft {
  return {
    ingredients: options.ingredients,
    packagingCostPerPortion: options.packaging,
    laborCostPerPortion: options.labor,
    utilityCostPerPortion: options.utility,
    overheadCostPerPortion: options.overhead,
    wastagePct: options.wastagePct,
    platformFeePct: options.platformFeePct,
    otherVariablePct: options.otherVariablePct,
    targetMarginPct: options.targetMarginPct,
    fixedCostsMonthly: { ...DEFAULT_FIXED_COSTS },
    unitsPerDay: options.units,
    notes: options.notes,
    assumptions: options.assumptions,
  };
}

