import type { CostItem, CostModelDraft, Persona, UnitsPerDay } from '~/shared/types';
import { DEFAULT_FIXED_COSTS } from '~/shared/economics/inputs';

/** Shared builders used by every business-model template. */

type CostItemRow = [name: string, qtyPerUnit: number, unit: string, packPrice: number, packSize: number, packUnit: string];

export function costItems(rows: CostItemRow[]): CostItem[] {
  return rows.map((row, index) => ({
    id: `cost-item-${index + 1}`,
    name: row[0],
    qtyPerUnit: row[1],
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

interface DraftOptions {
  costItems: CostItem[];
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

export function makeDraft(options: DraftOptions): CostModelDraft {
  return {
    costItems: options.costItems,
    packagingCostPerUnit: options.packaging,
    laborCostPerUnit: options.labor,
    utilityCostPerUnit: options.utility,
    overheadCostPerUnit: options.overhead,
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
