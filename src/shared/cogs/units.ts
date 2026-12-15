import type { Ingredient } from '~/shared/types';
import { toNumber } from '~/shared/format';

/* -------------------------------------------------------------------------- */

const UNIT_ALIASES: Record<string, string> = {
  g: 'g',
  gram: 'g',
  grams: 'g',
  gr: 'g',
  kg: 'kg',
  kilo: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ons: 'ons',
  mg: 'mg',
  ml: 'ml',
  milliliter: 'ml',
  mililiter: 'ml',
  cc: 'ml',
  l: 'l',
  liter: 'l',
  litre: 'l',
  liters: 'l',
  pcs: 'pcs',
  pc: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  buah: 'pcs',
  biji: 'pcs',
  butir: 'pcs',
  potong: 'pcs',
  lembar: 'pcs',
  ekor: 'pcs',
  porsi: 'pcs',
  portion: 'pcs',
  set: 'pcs',
  pak: 'pcs',
  pack: 'pcs',
  bks: 'pcs',
  bungkus: 'pcs',
  cup: 'pcs',
  gelas: 'pcs',
  botol: 'pcs',
  bottle: 'pcs',
  kotak: 'pcs',
  box: 'pcs',
  slice: 'pcs',
  sachet: 'pcs',
  roll: 'pcs',
  sheet: 'pcs',
  sheets: 'pcs',
  clove: 'pcs',
  cloves: 'pcs',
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
