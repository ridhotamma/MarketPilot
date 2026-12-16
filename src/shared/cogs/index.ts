export { normalizeUnit, conversionFactor, calculateIngredientCost } from '~/shared/cogs/units';
export {
  DEFAULT_FIXED_COSTS,
  DEFAULT_UNITS_PER_DAY,
  totalFixedCosts,
  sanitizeIngredients,
  buildCogsInput,
  normalizeCogsInput,
  type BuildCogsOptions,
} from '~/shared/cogs/inputs';
export { computeCogs, marginScoreFromGrossMargin } from '~/shared/cogs/calculator';
