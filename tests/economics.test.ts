import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_FIXED_COSTS,
  buildCostModelInput,
  calculateCostItemCost,
  computeEconomics,
  conversionFactor,
  marginScoreFromGrossMargin,
  normalizeCostModelInput,
  sanitizeCostItems,
  totalFixedCosts,
} from '~/shared/economics';
import { BUSINESS_TEMPLATES, getTemplate } from '~/shared/data/templates';
import { calculateLocationScores } from '~/shared/location';
import { computeBaselinePricing } from '~/server/modules/analysis';
import type { CostItem, CostModelInput, IdeaBrief } from '~/shared/types';

function costItem(partial: Partial<CostItem> = {}): CostItem {
  return {
    id: 'i1',
    name: 'Direct material',
    qtyPerUnit: 100,
    unit: 'g',
    packPrice: 10,
    packSize: 1,
    packUnit: 'kg',
    ...partial,
  };
}

function baseInput(overrides: Partial<CostModelInput> = {}): CostModelInput {
  return {
    costItems: [costItem()],
    packagingCostPerUnit: 0.5,
    laborCostPerUnit: 0.4,
    utilityCostPerUnit: 0.2,
    overheadCostPerUnit: 0.1,
    wastagePct: 10,
    platformFeePct: 10,
    otherVariablePct: 2,
    fixedCostsMonthly: {
      rent: 200,
      salaries: 150,
      utilities: 50,
      equipmentDepreciation: 30,
      marketing: 20,
      other: 10,
    },
    sellingPrice: 5,
    targetMarginPct: 35,
    unitsPerDay: { conservative: 10, base: 30, optimistic: 50 },
    operatingDaysPerMonth: 26,
    ...overrides,
  };
}

describe('unit conversion and cost item calculations', () => {
  test('converts mass, volume, and count units', () => {
    expect(conversionFactor('gram', 'kg')).toBe(0.001);
    expect(conversionFactor('kg', 'gram')).toBe(1000);
    expect(conversionFactor('ml', 'liter')).toBe(0.001);
    expect(conversionFactor('oz', 'g')).toBeCloseTo(28.349523125, 6);
    expect(conversionFactor('lb', 'kg')).toBeCloseTo(0.45359237, 6);
    expect(conversionFactor('pcs', 'serving')).toBe(1);
    expect(conversionFactor('gram', 'ml')).toBeNull();
    expect(conversionFactor('liter', 'kg')).toBeNull();
  });

  test('computes cost per unit from quantity and pack size', () => {
    expect(
      calculateCostItemCost(costItem({ qtyPerUnit: 130, unit: 'g', packPrice: 42, packSize: 1, packUnit: 'kg' })).cost,
    ).toBeCloseTo(5.46, 6);
    expect(
      calculateCostItemCost(costItem({ qtyPerUnit: 150, unit: 'ml', packPrice: 19, packSize: 1, packUnit: 'liter' })).cost,
    ).toBeCloseTo(2.85, 6);
    expect(
      calculateCostItemCost(costItem({ qtyPerUnit: 1, unit: 'unit', packPrice: 30, packSize: 16, packUnit: 'unit' })).cost,
    ).toBeCloseTo(1.875, 6);
    expect(
      calculateCostItemCost(costItem({ qtyPerUnit: 5, unit: 'sheet', packPrice: 25, packSize: 50, packUnit: 'sheet' })).cost,
    ).toBeCloseTo(2.5, 6);
  });

  test('mismatched units fall back with a warning instead of NaN', () => {
    const result = calculateCostItemCost(costItem({ qtyPerUnit: 2, unit: 'liter', packPrice: 20, packSize: 4, packUnit: 'kg' }));
    expect(result.cost).toBeCloseTo(10, 6);
    expect(result.warning).toContain('does not match');
    const invalidPack = calculateCostItemCost(costItem({ packSize: 0 }));
    expect(invalidPack.cost).toBe(0);
    expect(invalidPack.warning).toContain('greater than 0');
  });
});

describe('computeEconomics', () => {
  test('computes direct costs, margins, break-even, and scenarios deterministically', () => {
    const result = computeEconomics(baseInput());
    expect(result.variableCostPerUnit).toBeCloseTo(1, 6);
    expect(result.wastageCostPerUnit).toBeCloseTo(0.1, 6);
    expect(result.directCostPerUnit).toBeCloseTo(2.3, 6);
    expect(result.feesPerUnit).toBeCloseTo(0.6, 6);
    expect(result.totalCostPerUnit).toBeCloseTo(2.9, 6);
    expect(result.grossProfitPerUnit).toBeCloseTo(2.7, 6);
    expect(result.grossMarginPct).toBeCloseTo(54, 6);
    expect(result.netProfitPerUnit).toBeCloseTo(2.1, 6);
    expect(result.netMarginPct).toBeCloseTo(42, 6);
    expect(result.variableCostPct).toBeCloseTo(20, 6);
    expect(result.contributionMarginPerUnit).toBeCloseTo(2.1, 6);

    // 2.3 / (1 - 0.12 - 0.35) = 4.3396 -> rounded up to 5
    expect(result.targetMarginPrice).toBeCloseTo(2.3 / 0.53, 6);
    expect(result.recommendedPriceRounded).toBe(5);

    expect(result.fixedCostsMonthlyTotal).toBe(460);
    expect(result.breakEvenUnitsPerMonth).toBeCloseTo(460 / 2.1, 6);
    expect(result.breakEvenUnitsPerDay).toBeCloseTo(460 / 2.1 / 26, 6);
    expect(result.breakEvenRevenueMonthly).toBeCloseTo((460 / 2.1) * 5, 6);

    const base = result.scenarios.find((scenario) => scenario.key === 'base')!;
    expect(base.unitsPerMonth).toBe(780);
    expect(base.revenueMonthly).toBe(3_900);
    expect(base.directCostsMonthly).toBeCloseTo(780 * 2.3, 6);
    expect(base.feesMonthly).toBeCloseTo(468, 6);
    expect(base.profitMonthly).toBeCloseTo(780 * 2.1 - 460, 6);
    expect(base.profitYearly).toBeCloseTo(base.profitMonthly * 12, 6);
    expect(result.isValid).toBe(true);
    expect(result.warnings).toHaveLength(0);
    expect(result.priceLadder.map((row) => row.marginPct)).toEqual([25, 35, 45]);
    expect(result.priceLadder[1]!.price).toBe(5);
  });

  test('warns for underpricing, negative contribution, impossible targets, and empty input', () => {
    const cheap = computeEconomics(baseInput({ sellingPrice: 2 }));
    expect(cheap.grossProfitPerUnit).toBeLessThan(0);
    expect(cheap.breakEvenUnitsPerMonth).toBeNull();
    expect(cheap.warnings.some((warning) => warning.includes('below direct cost per unit'))).toBe(true);
    expect(cheap.warnings.some((warning) => warning.includes('not positive'))).toBe(true);

    const impossible = computeEconomics(baseInput({ platformFeePct: 70, targetMarginPct: 40 }));
    expect(impossible.warnings.some((warning) => warning.includes('too high to solve'))).toBe(true);
    expect(impossible.targetMarginPrice).toBeGreaterThan(0);

    const empty = computeEconomics(baseInput({ costItems: [], sellingPrice: 0 }));
    expect(empty.isValid).toBe(false);
    expect(empty.warnings.some((warning) => warning.includes('No cost items yet'))).toBe(true);
    expect(empty.warnings.some((warning) => warning.includes('Selling price is not set'))).toBe(true);
  });

  test('sanitizes malformed and hostile numeric input', () => {
    const dirty = baseInput({
      packagingCostPerUnit: -500,
      wastagePct: 999,
      platformFeePct: 500,
      targetMarginPct: -10,
      sellingPrice: Number.NaN,
    });
    const result = computeEconomics(dirty);
    expect(Number.isFinite(result.directCostPerUnit)).toBe(true);
    expect(result.sellingPrice).toBe(0);
    expect(result.isValid).toBe(false);
    expect(result.feesPerUnit).toBe(0);

    const normalized = normalizeCostModelInput({ ...dirty, costItems: [costItem({ packPrice: -10 })] });
    expect(normalized.packagingCostPerUnit).toBe(0);
    expect(normalized.costItems[0]!.packPrice).toBe(0);
    expect(normalized.operatingDaysPerMonth).toBe(26);
  });

  test('buildCostModelInput merges defaults safely', () => {
    const input = buildCostModelInput(
      {
        costItems: [costItem()],
        packagingCostPerUnit: 0.3,
        laborCostPerUnit: 0,
        utilityCostPerUnit: 0,
        overheadCostPerUnit: 0,
        wastagePct: 2,
        platformFeePct: 5,
        otherVariablePct: 1,
        fixedCostsMonthly: { rent: 0 },
        unitsPerDay: { base: 12 },
      },
      {
        fallbackPrice: 8,
        fallbackTargetMarginPct: 30,
        fallbackUnits: { conservative: 8, base: 20, optimistic: 30 },
        operatingDaysPerMonth: 24,
      },
    );
    expect(input.sellingPrice).toBe(8);
    expect(input.targetMarginPct).toBe(30);
    expect(input.fixedCostsMonthly.rent).toBe(0);
    expect(input.fixedCostsMonthly.salaries).toBe(DEFAULT_FIXED_COSTS.salaries);
    expect(input.unitsPerDay).toEqual({ conservative: 8, base: 12, optimistic: 30 });
    expect(input.operatingDaysPerMonth).toBe(24);
    expect(totalFixedCosts(input.fixedCostsMonthly)).toBeGreaterThan(0);
    expect(sanitizeCostItems(undefined)).toEqual([]);
  });

  test('maps gross margin to a 0-100 score', () => {
    expect(marginScoreFromGrossMargin(0)).toBe(0);
    expect(marginScoreFromGrossMargin(40)).toBe(64);
    expect(marginScoreFromGrossMargin(100)).toBe(100);
    expect(marginScoreFromGrossMargin(-20)).toBe(0);
  });
});

describe('business template sanity', () => {
  test('all templates have unique ids, valid cost items, and healthy baseline pricing', () => {
    expect(BUSINESS_TEMPLATES.length).toBe(9);
    expect(new Set(BUSINESS_TEMPLATES.map((template) => template.id)).size).toBe(BUSINESS_TEMPLATES.length);
    for (const template of BUSINESS_TEMPLATES) {
      const brief: IdeaBrief = {
        idea: `Start a ${template.shortLabel.toLowerCase()} business`,
        categoryId: template.id,
        location: 'Test City',
        regionCode: 'US',
        budget: 10_000,
        channels: ['online', 'in-person', 'delivery'],
      };
      const research = {
        generatedAt: new Date().toISOString(),
        queryTerms: [],
        regionCode: 'US',
        signals: [],
        trendKeywords: [],
        sourceStats: [],
        trendsStatus: 'ok' as const,
        momentum: { signalCount: 0, recent30dCount: 0, sourceCount: 0, matchedTrendCount: 0, score: 25 },
        topKeywords: [],
        notes: [],
      };
      const location = calculateLocationScores(brief);
      const baseline = computeBaselinePricing({ brief, template, research, location });
      expect(baseline.baseResult.variableCostPerUnit).toBeGreaterThan(0);
      expect(baseline.baseResult.directCostPerUnit).toBeGreaterThan(baseline.baseResult.variableCostPerUnit);
      expect(baseline.baseResult.warnings.filter((warning) => warning.includes('does not match'))).toEqual([]);
      expect(baseline.baseResult.grossMarginPct).toBeGreaterThan(20);
      expect(baseline.recommendedPrice).toBeGreaterThanOrEqual(template.priceBand.standard[0]);
      expect(baseline.recommendedPrice).toBeLessThanOrEqual(template.priceBand.standard[1]);
      expect(template.personas.length).toBe(3);
      expect(template.offerIdeas.length).toBeGreaterThanOrEqual(3);
    }
  });

  test('template detection works for key business models', () => {
    expect(getTemplate('saas').id).toBe('saas');
    expect(getTemplate('missing').id).toBe('general');
  });
});
