import type {
  AiAnalysis,
  AiMeta,
  AnalysisReport,
  CostModelDraft,
  CostModelInput,
  IdeaBrief,
  Kpi,
  LocationAiPick,
  LocationResult,
  ResearchBundle,
  ResearchSourceInfo,
  SourceStat,
} from '~/shared/types';
import { CHANNEL_LABELS } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';
import { buildCostModelInput, computeEconomics, marginScoreFromGrossMargin } from '~/shared/economics';
import { COMPONENT_LABELS } from '~/shared/location';
import { clamp, createId, formatAmount } from '~/shared/format';
import { SOURCE_REGISTRY } from '~/server/modules/research/domain/source-registry';
import { REPORT_VERSION, matchAreaName, scoreLabel } from '~/server/modules/analysis/domain/brief';
import {
  buildLocalExecutiveSummary,
  buildPricingRationale,
  computeBaselinePricing,
  type LocalContext,
} from '~/server/modules/analysis/domain/local';

export interface AssembleReportInput {
  brief: IdeaBrief;
  template: BusinessTemplate;
  research: ResearchBundle;
  location: LocationResult;
  aiAnalysis: AiAnalysis | null;
  aiMeta: AiMeta;
  local: AiAnalysis;
  timings: { startedAt: number; researchMs: number; aiMs: number };
}

function nonEmptyList(list: string[] | undefined | null): string[] {
  return Array.isArray(list) ? list.filter((item) => typeof item === 'string' && item.trim().length > 0) : [];
}

function pickList<T>(aiList: T[] | undefined | null, fallback: T[]): T[] {
  return Array.isArray(aiList) && aiList.length > 0 ? aiList : fallback;
}

function mergeCostModelDraft(base: CostModelDraft, partial: Partial<CostModelDraft> | null | undefined): CostModelDraft {
  if (!partial) return structuredClone(base);
  const merged: CostModelDraft = {
    ...structuredClone(base),
    ...partial,
    costItems:
      Array.isArray(partial.costItems) && partial.costItems.length > 0 ? partial.costItems : structuredClone(base).costItems,
    fixedCostsMonthly: { ...(base.fixedCostsMonthly ?? {}), ...(partial.fixedCostsMonthly ?? {}) },
    unitsPerDay: { ...(base.unitsPerDay ?? {}), ...(partial.unitsPerDay ?? {}) },
    assumptions: partial.assumptions && partial.assumptions.length > 0 ? partial.assumptions : base.assumptions,
    notes: partial.notes || base.notes,
  };
  for (const key of [
    'packagingCostPerUnit',
    'laborCostPerUnit',
    'utilityCostPerUnit',
    'overheadCostPerUnit',
    'wastagePct',
    'platformFeePct',
    'otherVariablePct',
    'targetMarginPct',
  ] as const) {
    const value = merged[key];
    if (value === undefined || value === null || !Number.isFinite(value as number)) {
      (merged as unknown as Record<string, unknown>)[key] = base[key];
    }
  }
  return merged;
}

function mergeAiPicks(
  location: LocationResult,
  aiPicks: { name: string; reason: string; suggestedMicroLocations?: string[]; watchouts?: string[] }[] | undefined,
): { picks: LocationAiPick[]; invalidNames: string[] } {
  const picks: LocationAiPick[] = [];
  const invalidNames: string[] = [];
  if (!Array.isArray(aiPicks)) return { picks, invalidNames };
  const seen = new Set<string>();
  for (const raw of aiPicks.slice(0, 6)) {
    const area = matchAreaName(raw.name, location.rows);
    if (!area) {
      invalidNames.push(raw.name);
      continue;
    }
    if (seen.has(area.id)) continue;
    seen.add(area.id);
    const fallbackMicro = area.raw.displayName ? [area.raw.displayName] : [area.name];
    picks.push({
      name: area.name,
      matchedAreaId: area.id,
      reason: raw.reason || area.rationale || '',
      suggestedMicroLocations: raw.suggestedMicroLocations?.length ? raw.suggestedMicroLocations : fallbackMicro,
      watchouts: raw.watchouts ?? [],
    });
  }
  return { picks, invalidNames };
}

export function buildSourcesUsed(sourceStats: SourceStat[]): ResearchSourceInfo[] {
  return SOURCE_REGISTRY.map((source) => {
    const stat = sourceStats.find((item) => item.id === source.id);
    return {
      id: source.id,
      name: source.name,
      url: source.url,
      category: source.category,
      region: source.region,
      credibility: source.credibility,
      description: source.description,
      count: stat?.count ?? 0,
      status: stat?.status ?? 'skipped',
      ...(stat?.note ? { note: stat.note } : {}),
    };
  });
}

export function assembleReport(input: AssembleReportInput): AnalysisReport {
  const { brief, template, research, location, aiAnalysis: ai, aiMeta, local, timings } = input;
  const warnings: string[] = [];
  const ctx: LocalContext = { brief, template, research, location };
  const baseline = computeBaselinePricing(ctx);
  const existingSignalIds = new Set(research.signals.map((signal) => signal.id));

  /* ------------------------------ Narrative merge ----------------------- */
  const localTrend = local.trend!;
  const aiTrend = ai?.trend;
  const trendScore = clamp(Math.round(aiTrend?.score ?? localTrend.score ?? 50), 0, 100);
  const drivers = pickList(aiTrend?.drivers, localTrend.drivers ?? [])
    .slice(0, 6)
    .map((driver) => ({
      ...driver,
      sourceIds: (driver.sourceIds ?? []).filter((id) => existingSignalIds.has(id)).slice(0, 6),
    }));
  const trendRisks = pickList(aiTrend?.risks, localTrend.risks ?? []).slice(0, 6);
  const opportunities = pickList(nonEmptyList(aiTrend?.opportunities), localTrend.opportunities ?? []).slice(0, 8);

  const localBuyers = local.buyers!;
  const buyers = {
    personas: pickList(ai?.buyers?.personas, localBuyers.personas ?? []).slice(0, 5),
    primaryPersona:
      ai?.buyers?.primaryPersona || ai?.buyers?.personas?.[0]?.name || localBuyers.primaryPersona || 'Primary buyer',
    sizingNote: ai?.buyers?.sizingNote || localBuyers.sizingNote || '',
  };
  if (buyers.personas.length === 0) buyers.personas = localBuyers.personas ?? [];

  const localPositioning = local.positioning!;
  const positioning = {
    valueProposition: ai?.positioning?.valueProposition || localPositioning.valueProposition || '',
    differentiators: pickList(nonEmptyList(ai?.positioning?.differentiators), localPositioning.differentiators ?? []).slice(0, 8),
    offerIdeas: pickList(ai?.positioning?.offerIdeas, localPositioning.offerIdeas ?? []).slice(0, 8),
    brandingIdeas: pickList(nonEmptyList(ai?.positioning?.brandingIdeas), localPositioning.brandingIdeas ?? []).slice(0, 8),
    salesChannels: pickList(ai?.positioning?.salesChannels, localPositioning.salesChannels ?? []).slice(0, 6),
  };

  /* ------------------------------ Unit economics & pricing --------------- */
  const mergedDraft = mergeCostModelDraft(template.costModelDraft, ai?.costModelDraft);
  const targetMarginPct = clamp(
    Number.isFinite(Number(mergedDraft.targetMarginPct)) ? Number(mergedDraft.targetMarginPct) : template.targetMarginPct,
    5,
    80,
  );

  const aiRecommendedPrice = ai?.pricing?.recommendedPrice;
  let sellingPrice: number;
  if (brief.targetPrice && brief.targetPrice > 0) sellingPrice = brief.targetPrice;
  else if (typeof aiRecommendedPrice === 'number' && Number.isFinite(aiRecommendedPrice) && aiRecommendedPrice > 0)
    sellingPrice = Math.round(aiRecommendedPrice);
  else sellingPrice = baseline.recommendedPrice;

  const buildInput = (price: number): CostModelInput =>
    buildCostModelInput(mergedDraft, {
      sellingPrice: price,
      targetMarginPct,
      operatingDaysPerMonth: 26,
      fallbackUnits: template.demand,
      fallbackTargetMarginPct: template.targetMarginPct,
    });

  let result = computeEconomics(buildInput(sellingPrice));
  if (!brief.targetPrice && result.directCostPerUnit > 0 && sellingPrice < result.directCostPerUnit) {
    const safePrice = baseline.recommendedPrice;
    warnings.push(
      `The AI-recommended price (${formatAmount(sellingPrice)}) is below direct cost per unit (${formatAmount(result.directCostPerUnit)}). The price was aligned to ${formatAmount(safePrice)} using the business-model benchmark.`,
    );
    sellingPrice = safePrice;
    result = computeEconomics(buildInput(sellingPrice));
  }

  const priceMin = clamp(
    Math.round(
      Number.isFinite(Number(ai?.pricing?.priceMin)) && Number(ai!.pricing!.priceMin!) > 0
        ? Number(ai!.pricing!.priceMin)
        : baseline.priceMin,
    ),
    1,
    1_000_000_000,
  );
  const priceMax = Math.max(
    priceMin,
    Math.round(
      Number.isFinite(Number(ai?.pricing?.priceMax)) && Number(ai!.pricing!.priceMax!) > 0
        ? Number(ai!.pricing!.priceMax)
        : baseline.priceMax,
    ),
  );

  const rationale =
    ai?.pricing?.rationale ||
    buildPricingRationale({ template, price: sellingPrice, result, targetMarginPct, min: priceMin, max: priceMax });

  const pricing = {
    strategy: ai?.pricing?.strategy || local.pricing?.strategy || 'Cost-plus pricing anchored to template benchmarks',
    recommendedPrice: sellingPrice,
    priceMin,
    priceMax,
    rationale,
    psychologicalPrice:
      typeof ai?.pricing?.psychologicalPrice === 'number' && ai.pricing.psychologicalPrice > 0
        ? Math.round(ai.pricing.psychologicalPrice)
        : sellingPrice,
    bundleIdeas: pickList(nonEmptyList(ai?.pricing?.bundleIdeas), local.pricing?.bundleIdeas ?? []).slice(0, 6),
    competitorBandNote: ai?.pricing?.competitorBandNote || local.pricing?.competitorBandNote || '',
    targetMarginPct,
  };

  /* ------------------------------ Location enrichment -------------------- */
  const aiLocation = ai?.location;
  let mergedPicks: LocationAiPick[] = [];
  if (aiLocation?.topAreas && aiLocation.topAreas.length > 0) {
    const { picks, invalidNames } = mergeAiPicks(location, aiLocation.topAreas);
    mergedPicks = picks;
    if (picks.length === 0) {
      warnings.push('Area names returned by AI were not recognized; the Locations tab shows the engine ranking only.');
    } else if (invalidNames.length > 0) {
      warnings.push(`Some AI area names were not recognized and were ignored: ${invalidNames.slice(0, 3).join(', ')}.`);
    }
  }
  const topThree = location.top.map((row) => `${row.name} (${row.score})`).join(', ');
  const topRow = location.top[0];
  const dominantWeights = (Object.keys(location.weights) as (keyof typeof location.weights)[])
    .sort((a, b) => location.weights[b] - location.weights[a])
    .slice(0, 3)
    .map((key) => COMPONENT_LABELS[key])
    .join(', ');
  const channelNames = brief.channels.map((channel) => CHANNEL_LABELS[channel]);
  const locationFinal: LocationResult = {
    ...location,
    aiStrategyNote:
      aiLocation?.strategyNote ||
      `For a ${location.focusLabel.toLowerCase()} focus with a ${formatAmount(brief.budget, { compact: true })} budget, the scoring engine ranks ${topThree || brief.location} highest. Start by validating ${topRow?.raw.displayName ?? topRow?.name ?? brief.location} and testing demand through ${channelNames.join(', ')} before committing to a lease or large fixed cost.`,
    channelFit:
      aiLocation?.channelFit || `Selected channels: ${channelNames.join(', ')}. Location weights emphasize ${dominantWeights}.`,
    ...(mergedPicks.length > 0 ? { aiPicks: mergedPicks } : {}),
  };

  /* ------------------------------ Scores ---------------------------------- */
  const locationScore = location.top[0]?.score ?? 0;
  const marginScore = marginScoreFromGrossMargin(result.grossMarginPct);
  const overall = clamp(Math.round(0.4 * trendScore + 0.35 * locationScore + 0.25 * marginScore), 0, 100);
  const scores = { overall, trend: trendScore, margin: marginScore, location: locationScore, label: scoreLabel(overall) };

  /* ------------------------------ Financial notes ------------------------- */
  const localFinancial = local.financialNotes!;
  const financialNotes = {
    assumptions: pickList(nonEmptyList(ai?.financialNotes?.assumptions), localFinancial.assumptions ?? []).slice(0, 10),
    kpis: pickList<Kpi>(ai?.financialNotes?.kpis, localFinancial.kpis ?? []).slice(0, 8),
    risks: pickList(nonEmptyList(ai?.financialNotes?.risks), localFinancial.risks ?? []).slice(0, 8),
  };

  /* ------------------------------ Validation & plan ----------------------- */
  const localValidation = local.validation!;
  const validation = {
    experiments: pickList(ai?.validation?.experiments, localValidation.experiments ?? []).slice(0, 6),
    thirtyDayPlan: pickList(ai?.validation?.thirtyDayPlan, localValidation.thirtyDayPlan ?? [])
      .slice(0, 6)
      .sort((a, b) => a.week - b.week),
  };

  /* ------------------------------ Source insights ------------------------- */
  const aiInsights = (ai?.sourceInsights ?? []).filter(
    (item) => item.sourceId && existingSignalIds.has(item.sourceId) && item.insight.trim(),
  );
  const localInsights = (local.sourceInsights ?? []).filter((item) => existingSignalIds.has(item.sourceId));
  const sourceInsights = aiInsights.length > 0 ? aiInsights.slice(0, 8) : localInsights.slice(0, 6);

  /* ------------------------------ Executive summary ----------------------- */
  const executiveSummary =
    ai?.executiveSummary && ai.executiveSummary.trim().length > 20
      ? ai.executiveSummary.trim()
      : buildLocalExecutiveSummary({ brief, scores, pricing, result, locationTop: location.top, template });

  const trendSection = {
    score: trendScore,
    verdict: aiTrend?.verdict || localTrend.verdict || '',
    stage: aiTrend?.stage || localTrend.stage || 'Mature',
    drivers,
    risks: trendRisks,
    opportunities,
    momentum: research.momentum,
  };

  const confidence =
    aiMeta.status === 'ai'
      ? (ai?.confidence ?? (research.signals.length >= 8 ? 'medium' : 'low'))
      : research.signals.length >= 8
        ? 'medium'
        : (local.confidence ?? 'low');

  const allWarnings = [...new Set([...result.warnings, ...warnings])];
  const costModelInput = buildInput(sellingPrice);

  const marketContext = {
    location: brief.location,
    topArea: location.top[0]?.name ?? brief.location,
    topAreaScore: location.top[0]?.score ?? 0,
    addressableNote: `Starting volume assumption: ${costModelInput.unitsPerDay.conservative}–${costModelInput.unitsPerDay.optimistic} units/day across ${costModelInput.operatingDaysPerMonth} operating days/month (realistic case ${costModelInput.unitsPerDay.base} units/day), validated through pre-orders or a small pilot.`,
  };

  return {
    id: createId('rpt'),
    createdAt: new Date().toISOString(),
    brief,
    engine: aiMeta.status === 'ai' ? 'hybrid' : 'local',
    ai: aiMeta,
    executiveSummary,
    scores,
    trend: trendSection,
    buyers: { ...buyers, marketContext },
    positioning,
    pricing,
    economics: {
      input: costModelInput,
      draftNotes: mergedDraft.notes || template.costModelDraft.notes || '',
      draftAssumptions: (mergedDraft.assumptions ?? []).slice(0, 8),
      result,
    },
    location: locationFinal,
    financialNotes,
    validation,
    sourceInsights,
    confidence,
    dataGaps: [...new Set(ai?.dataGaps && ai.dataGaps.length > 0 ? ai.dataGaps : (local.dataGaps ?? []))].slice(0, 8),
    research,
    sourcesUsed: buildSourcesUsed(research.sourceStats),
    warnings: allWarnings,
    meta: {
      durationMs: Date.now() - timings.startedAt,
      researchMs: timings.researchMs,
      aiMs: timings.aiMs,
      version: REPORT_VERSION,
    },
  };
}
