import type { CostItem } from '~/shared/types';
import { toNumber } from '~/shared/format';

/* -------------------------------------------------------------------------- */
/* Unit normalization                                                         */
/* -------------------------------------------------------------------------- */

const UNIT_ALIASES: Record<string, string> = {
  // Mass
  mg: 'mg',
  milligram: 'mg',
  milligrams: 'mg',
  g: 'g',
  gram: 'g',
  grams: 'g',
  gr: 'g',
  kg: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  // Volume
  ml: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  mililiter: 'ml',
  cc: 'ml',
  l: 'l',
  liter: 'l',
  liters: 'l',
  litre: 'l',
  litres: 'l',
  // Count
  pcs: 'unit',
  pc: 'unit',
  piece: 'unit',
  pieces: 'unit',
  unit: 'unit',
  units: 'unit',
  item: 'unit',
  items: 'unit',
  serving: 'unit',
  servings: 'unit',
  portion: 'unit',
  portions: 'unit',
  set: 'unit',
  sets: 'unit',
  pack: 'unit',
  packs: 'unit',
  package: 'unit',
  packages: 'unit',
  box: 'unit',
  boxes: 'unit',
  sheet: 'unit',
  sheets: 'unit',
  roll: 'unit',
  rolls: 'unit',
  slice: 'unit',
  slices: 'unit',
  bottle: 'unit',
  bottles: 'unit',
  cup: 'unit',
  cups: 'unit',
  sachet: 'unit',
  sachets: 'unit',
};

type UnitDimension = 'mass' | 'volume' | 'count';

const UNIT_INFO: Record<string, { dimension: UnitDimension; toBase: number }> = {
  mg: { dimension: 'mass', toBase: 0.001 },
  g: { dimension: 'mass', toBase: 1 },
  kg: { dimension: 'mass', toBase: 1000 },
  oz: { dimension: 'mass', toBase: 28.349523125 },
  lb: { dimension: 'mass', toBase: 453.59237 },
  ml: { dimension: 'volume', toBase: 1 },
  l: { dimension: 'volume', toBase: 1000 },
  unit: { dimension: 'count', toBase: 1 },
};

export function normalizeUnit(unit: string): string | null {
  const key = String(unit ?? '')
    .trim()
    .toLowerCase();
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
    return String(fromUnit ?? '')
      .trim()
      .toLowerCase() ===
      String(toUnit ?? '')
        .trim()
        .toLowerCase()
      ? 1
      : null;
  }
  const a = UNIT_INFO[from];
  const b = UNIT_INFO[to];
  if (!a || !b) return null;
  if (a.dimension !== b.dimension) return null;
  return a.toBase / b.toBase;
}

/** Cost of one cost item line for a single unit sold. */
export function calculateCostItemCost(item: CostItem): { cost: number; warning?: string } {
  const qty = Math.max(0, toNumber(item.qtyPerUnit));
  const packPrice = Math.max(0, toNumber(item.packPrice));
  const packSize = toNumber(item.packSize);
  if (packSize <= 0) {
    return { cost: 0, warning: `Pack size for "${item.name || 'cost item'}" must be greater than 0.` };
  }
  if (qty <= 0) return { cost: 0 };

  const factor = conversionFactor(item.unit, item.packUnit);
  if (factor !== null) {
    return { cost: (packPrice * qty * factor) / packSize };
  }
  return {
    cost: (packPrice * qty) / packSize,
    warning: `Unit "${item.unit}" does not match pack unit "${item.packUnit}" for "${item.name}". Calculation assumed the same unit.`,
  };
}
