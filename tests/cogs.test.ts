import { describe, expect, test } from 'bun:test';
import {
  buildCogsInput,
  calculateIngredientCost,
  computeCogs,
  conversionFactor,
  marginScoreFromGrossMargin,
  normalizeCogsInput,
  sanitizeIngredients,
  totalFixedCosts,
} from '~/shared/cogs';
import { CATEGORIES, DEFAULT_FIXED_COSTS } from '~/shared/data/categories';
import { computeBaselinePricing } from '~/server/modules/analysis';
import type { CogsInput, Ingredient } from '~/shared/types';

function ingredient(partial: Partial<Ingredient> = {}): Ingredient {
  return {
    id: 'i1',
    name: 'Ingredient',
    qtyPerPortion: 100,
    unit: 'gram',
    packPrice: 10_000,
    packSize: 1,
    packUnit: 'kg',
    ...partial,
  };
}

function baseInput(overrides: Partial<CogsInput> = {}): CogsInput {
  return {
    ingredients: [ingredient()],
    packagingCostPerPortion: 500,
    laborCostPerPortion: 400,
    utilityCostPerPortion: 200,
    overheadCostPerPortion: 100,
    wastagePct: 10,
    platformFeePct: 10,
    otherVariablePct: 2,
    fixedCostsMonthly: {
      rent: 2_000_000,
      salaries: 1_500_000,
      utilities: 500_000,
      equipmentDepreciation: 300_000,
      marketing: 200_000,
      other: 100_000,
    },
    sellingPrice: 5_000,
    targetMarginPct: 35,
    unitsPerDay: { conservative: 10, base: 30, optimistic: 50 },
    operatingDaysPerMonth: 26,
    ...overrides,
  };
}

describe('unit conversion and ingredient costs', () => {
  test('converts mass, volume, and count units', () => {
    expect(conversionFactor('gram', 'kg')).toBe(0.001);
    expect(conversionFactor('kg', 'gram')).toBe(1000);
    expect(conversionFactor('ml', 'liter')).toBe(0.001);
    expect(conversionFactor('pcs', 'portion')).toBe(1);
    expect(conversionFactor('gram', 'ml')).toBeNull();
    expect(conversionFactor('liter', 'kg')).toBeNull();
  });

  test('computes per-portion cost from quantity and pack size', () => {
    expect(
      calculateIngredientCost(ingredient({ qtyPerPortion: 130, unit: 'gram', packPrice: 42_000, packSize: 1, packUnit: 'kg' }))
        .cost,
    ).toBeCloseTo(5460, 6);
    expect(
      calculateIngredientCost(ingredient({ qtyPerPortion: 150, unit: 'ml', packPrice: 19_000, packSize: 1, packUnit: 'liter' }))
        .cost,
    ).toBeCloseTo(2850, 6);
    expect(
      calculateIngredientCost(ingredient({ qtyPerPortion: 1, unit: 'pcs', packPrice: 30_000, packSize: 16, packUnit: 'pcs' }))
        .cost,
    ).toBeCloseTo(1875, 6);
    expect(
      calculateIngredientCost(ingredient({ qtyPerPortion: 5, unit: 'sheet', packPrice: 25_000, packSize: 50, packUnit: 'sheet' }))
        .cost,
    ).toBeCloseTo(2500, 6);
  });

  test('mismatched units fall back with a warning instead of NaN', () => {
    const result = calculateIngredientCost(
      ingredient({ qtyPerPortion: 2, unit: 'liter', packPrice: 20_000, packSize: 4, packUnit: 'kg' }),
    );
    expect(result.cost).toBeCloseTo(10_000, 6);
    expect(result.warning).toContain('does not match');
    const invalidPack = calculateIngredientCost(ingredient({ packSize: 0 }));
    expect(invalidPack.cost).toBe(0);
    expect(invalidPack.warning).toContain('greater than 0');
  });
});

describe('computeCogs', () => {
  test('computes COGS, margins, break-even, and scenarios deterministically', () => {
    const result = computeCogs(baseInput());
    expect(result.ingredientCostPerPortion).toBeCloseTo(1000, 6);
    expect(result.wastageCostPerPortion).toBeCloseTo(100, 6);
    expect(result.directCostPerPortion).toBeCloseTo(2300, 6);
    expect(result.feesPerPortion).toBeCloseTo(600, 6);
    expect(result.totalCostPerPortion).toBeCloseTo(2900, 6);
    expect(result.grossProfitPerPortion).toBeCloseTo(2700, 6);
    expect(result.grossMarginPct).toBeCloseTo(54, 6);
    expect(result.netProfitPerPortion).toBeCloseTo(2100, 6);
    expect(result.netMarginPct).toBeCloseTo(42, 6);
    expect(result.foodCostPct).toBeCloseTo(20, 6);
    expect(result.contributionMarginPerPortion).toBeCloseTo(2100, 6);

    // 2300 / (1 - 0.12 - 0.35) = 4339.62 -> rounded up to 4500
    expect(result.targetMarginPrice).toBeCloseTo(2300 / 0.53, 6);
    expect(result.recommendedPriceRounded).toBe(4500);

    expect(result.fixedCostsMonthlyTotal).toBe(4_600_000);
    expect(result.breakEvenUnitsPerMonth).toBeCloseTo(4_600_000 / 2100, 6);
    expect(result.breakEvenUnitsPerDay).toBeCloseTo(4_600_000 / 2100 / 26, 6);
    expect(result.breakEvenRevenueMonthly).toBeCloseTo((4_600_000 / 2100) * 5000, 6);

    const base = result.scenarios.find((scenario) => scenario.key === 'base')!;
    expect(base.unitsPerMonth).toBe(780);
    expect(base.revenueMonthly).toBe(3_900_000);
    expect(base.cogsMonthly).toBeCloseTo(780 * 2300, 6);
    expect(base.feesMonthly).toBeCloseTo(468_000, 6);
    expect(base.profitMonthly).toBeCloseTo(780 * 2100 - 4_600_000, 6);
    expect(base.profitMonthly).toBeLessThan(0);
    expect(base.profitYearly).toBeCloseTo(base.profitMonthly * 12, 6);
    expect(result.isValid).toBe(true);
    expect(result.warnings).toHaveLength(0);
    expect(result.priceLadder.map((row) => row.marginPct)).toEqual([25, 35, 45]);
    expect(result.priceLadder[1]!.price).toBe(4500);
  });

  test('warns for underpricing, negative contribution, impossible targets, and empty input', () => {
    const cheap = computeCogs(baseInput({ sellingPrice: 2000 }));
    expect(cheap.grossProfitPerPortion).toBeLessThan(0);
    expect(cheap.breakEvenUnitsPerMonth).toBeNull();
    expect(cheap.warnings.some((warning) => warning.includes('below direct COGS'))).toBe(true);
    expect(cheap.warnings.some((warning) => warning.includes('not positive'))).toBe(true);

    const impossible = computeCogs(baseInput({ platformFeePct: 70, targetMarginPct: 40 }));
    expect(impossible.warnings.some((warning) => warning.includes('too high to solve'))).toBe(true);
    expect(impossible.targetMarginPrice).toBeGreaterThan(0);

    const empty = computeCogs(baseInput({ ingredients: [], sellingPrice: 0 }));
    expect(empty.isValid).toBe(false);
    expect(empty.warnings.some((warning) => warning.includes('No ingredients yet'))).toBe(true);
    expect(empty.warnings.some((warning) => warning.includes('Selling price is not set'))).toBe(true);
  });

  test('sanitizes malformed and hostile numeric input', () => {
    const dirty = baseInput({
      packagingCostPerPortion: -500,
      wastagePct: 999,
      platformFeePct: 500,
      targetMarginPct: -10,
      sellingPrice: Number.NaN,
    });
    const result = computeCogs(dirty);
    expect(Number.isFinite(result.directCostPerPortion)).toBe(true);
    expect(result.sellingPrice).toBe(0);
    expect(result.isValid).toBe(false);
    expect(result.feesPerPortion).toBe(0);

    const normalized = normalizeCogsInput({ ...dirty, ingredients: [ingredient({ packPrice: -10 })] });
    expect(normalized.packagingCostPerPortion).toBe(0);
    expect(normalized.ingredients[0]!.packPrice).toBe(0);
    expect(normalized.operatingDaysPerMonth).toBe(26);
  });

  test('buildCogsInput merges defaults safely', () => {
    const input = buildCogsInput(
      {
        ingredients: [ingredient()],
        packagingCostPerPortion: 300,
        laborCostPerPortion: 0,
        utilityCostPerPortion: 0,
        overheadCostPerPortion: 0,
        wastagePct: 2,
        platformFeePct: 5,
        otherVariablePct: 1,
        fixedCostsMonthly: { rent: 0 },
        unitsPerDay: { base: 12 },
      },
      {
        fallbackPrice: 8000,
        fallbackTargetMarginPct: 30,
        fallbackUnits: { conservative: 8, base: 20, optimistic: 30 },
        operatingDaysPerMonth: 24,
      },
    );
    expect(input.sellingPrice).toBe(8000);
    expect(input.targetMarginPct).toBe(30);
    expect(input.fixedCostsMonthly.rent).toBe(0);
    expect(input.fixedCostsMonthly.salaries).toBe(DEFAULT_FIXED_COSTS.salaries);
    expect(input.unitsPerDay).toEqual({ conservative: 8, base: 12, optimistic: 30 });
    expect(input.operatingDaysPerMonth).toBe(24);
    expect(totalFixedCosts(input.fixedCostsMonthly)).toBeGreaterThan(0);
    expect(sanitizeIngredients(undefined)).toEqual([]);
  });

  test('maps gross margin to a 0-100 score', () => {
    expect(marginScoreFromGrossMargin(0)).toBe(0);
    expect(marginScoreFromGrossMargin(40)).toBe(64);
    expect(marginScoreFromGrossMargin(100)).toBe(100);
    expect(marginScoreFromGrossMargin(-20)).toBe(0);
  });
});

describe('category templates sanity', () => {
  test('all categories have valid ingredients, conversions, and a healthy baseline price', () => {
    expect(CATEGORIES.length).toBe(11);
    expect(new Set(CATEGORIES.map((category) => category.id)).size).toBe(CATEGORIES.length);
    const categories = CATEGORIES.filter((category) => category.id !== 'general');
    for (const category of categories) {
      const baseline = computeBaselinePricing({
        brief: {
          idea: `Sell ${category.shortLabel}`,
          categoryId: category.id,
          city: 'Bandung City',
          budget: 15_000_000,
          channels: ['takeaway', 'delivery'],
        },
        category,
        research: {
          generatedAt: new Date().toISOString(),
          queryTerms: [],
          signals: [],
          trendKeywords: [],
          sourceStats: [],
          trendsStatus: 'ok',
          poiStatus: 'fallback',
          momentum: { signalCount: 0, recent30dCount: 0, sourceCount: 0, matchedTrendCount: 0, score: 25 },
          topKeywords: [],
          notes: [],
        },
        location: {
          weights: {} as never,
          focusLabel: '',
          rows: [],
          top: [],
          dataNotes: [],
          osmStatus: 'fallback',
          generatedAt: new Date().toISOString(),
        },
      });
      expect(baseline.baseResult.ingredientCostPerPortion).toBeGreaterThan(1000);
      expect(baseline.baseResult.directCostPerPortion).toBeGreaterThan(baseline.baseResult.ingredientCostPerPortion);
      expect(baseline.baseResult.warnings.filter((warning) => warning.includes('does not match'))).toEqual([]);
      expect(baseline.baseResult.grossMarginPct).toBeGreaterThan(20);
      expect(baseline.recommendedPrice).toBeGreaterThanOrEqual(category.priceBand.standard[0]);
      expect(baseline.recommendedPrice).toBeLessThanOrEqual(category.priceBand.standard[1]);
      expect(category.personas.length).toBe(3);
      expect(category.menuIdeas.length).toBeGreaterThanOrEqual(3);
    }
  });
});
