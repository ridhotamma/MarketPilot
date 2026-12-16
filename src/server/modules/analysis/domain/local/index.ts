export type { LocalContext, BaselinePricing } from '~/server/modules/analysis/domain/local/types';
export { computeBaselinePricing, buildPricingRationale } from '~/server/modules/analysis/domain/local/pricing';
export { localTrend } from '~/server/modules/analysis/domain/local/trend';
export { localBuyers } from '~/server/modules/analysis/domain/local/buyers';
export { fallbackSalesChannels, localPositioning } from '~/server/modules/analysis/domain/local/positioning';
export { localFinancialNotes } from '~/server/modules/analysis/domain/local/financial';
export { localValidation } from '~/server/modules/analysis/domain/local/validation';
export { buildLocalExecutiveSummary } from '~/server/modules/analysis/domain/local/narrative';
export { localHeuristicAnalysis, localPricing, localCostModelDraft } from '~/server/modules/analysis/domain/local/engine';
