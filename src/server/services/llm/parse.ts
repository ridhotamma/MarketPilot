import type {
  AiAnalysis,
  CogsDraft,
  Confidence,
  Ingredient,
  Kpi,
  MenuIdea,
  Persona,
  PlanWeek,
  PriceSensitivity,
  RiskItem,
  RiskSeverity,
  SalesChannelFit,
  SourceInsight,
  TrendDriver,
  ValidationExperiment,
} from '~/shared/types';
import { clamp, toNumber } from '~/shared/format';
import { LlmError } from '~/server/services/llm/client';

/**
 * Robust JSON extraction from LLM answers: strips code fences, respects
 * strings/escapes when matching braces, and tolerates trailing commas.
 */
export function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^```(?:json|JSON)?\s*/m, '')
    .replace(/```\s*$/m, '')
    .trim();

  const direct = tryParse(cleaned);
  if (direct) return direct.value;

  const start = cleaned.indexOf('{');
  if (start === -1) throw new LlmError('validation', 'The AI answer does not contain a JSON object.', { details: text.slice(0, 300) });

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let index = start; index < cleaned.length; index++) {
    const char = cleaned[index]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth++;
    else if (char === '}') {
      depth--;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end === -1) throw new LlmError('validation', 'The JSON object in the AI answer is incomplete (possibly truncated).', { details: text.slice(-300) });

  const candidate = cleaned.slice(start, end + 1);
  const parsed = tryParse(candidate) ?? tryParse(candidate.replace(/,\s*([}\]])/g, '$1'));
  if (parsed) return parsed.value;
  throw new LlmError('validation', 'The AI answer is not valid JSON.', { details: candidate.slice(0, 300) });
}

function tryParse(text: string): { value: unknown } | null {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Sanitizers                                                                 */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asString(value: unknown, maxLength = 4000): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsed = toNumber(trimmed, Number.NaN);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function asStringList(value: unknown, maxItems = 12): string[] {
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : typeof item === 'number' && Number.isFinite(item) ? String(item) : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item)) : [];
}

function asRecordArray(value: unknown, maxItems = 10): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).slice(0, maxItems);
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

function parseConfidence(value: unknown): Confidence | undefined {
  const lower = typeof value === 'string' ? value.toLowerCase() : '';
  return lower === 'low' || lower === 'medium' || lower === 'high' ? lower : undefined;
}

function parseSeverity(value: unknown): RiskSeverity {
  const lower = typeof value === 'string' ? value.toLowerCase() : '';
  return lower === 'low' || lower === 'medium' || lower === 'high' ? lower : 'medium';
}

function parseSensitivity(value: unknown): PriceSensitivity {
  const lower = typeof value === 'string' ? value.toLowerCase() : '';
  return lower === 'low' || lower === 'medium' || lower === 'high' ? lower : 'medium';
}

function parseDrivers(value: unknown): TrendDriver[] {
  return asRecordArray(value, 6)
    .map((item) => {
      const title = asString(item.title, 240);
      if (!title) return null;
      return { title, detail: asString(item.detail, 1200) ?? '', sourceIds: asStringList(item.sourceIds, 6) };
    })
    .filter((item): item is TrendDriver => item !== null);
}

function parseRisks(value: unknown): RiskItem[] {
  return asRecordArray(value, 6)
    .map((item) => {
      const title = asString(item.title, 200);
      if (!title) return null;
      return {
        title,
        severity: parseSeverity(item.severity),
        detail: asString(item.detail, 1200) ?? '',
        mitigation: asString(item.mitigation, 1200) ?? '',
      };
    })
    .filter((item): item is RiskItem => item !== null);
}

function parsePersonas(value: unknown): Persona[] {
  return asRecordArray(value, 5)
    .map((item) => {
      const name = asString(item.name, 140);
      if (!name) return null;
      const share = asNumber(item.estimatedSharePct);
      return {
        name,
        segment: asString(item.segment, 120) ?? '',
        ageRange: asString(item.ageRange, 40) ?? '',
        description: asString(item.description, 800) ?? '',
        needs: asStringList(item.needs, 6),
        buyingTriggers: asStringList(item.buyingTriggers, 6),
        priceSensitivity: parseSensitivity(item.priceSensitivity),
        whereToFind: asStringList(item.whereToFind, 6),
        ...(share !== undefined ? { estimatedSharePct: clamp(share, 0, 100) } : {}),
      };
    })
    .filter((item): item is Persona => item !== null);
}

function parseMenuIdeas(value: unknown): MenuIdea[] {
  return asRecordArray(value, 8)
    .map((item) => {
      const name = asString(item.name, 160);
      if (!name) return null;
      const price = asNumber(item.price);
      return {
        name,
        description: asString(item.description, 600) ?? '',
        ...(price !== undefined ? { price: Math.max(0, price) } : {}),
        ...(asString(item.role, 80) ? { role: asString(item.role, 80)! } : {}),
      };
    })
    .filter((item): item is MenuIdea => item !== null);
}

function parseChannels(value: unknown): SalesChannelFit[] {
  return asRecordArray(value, 6)
    .map((item) => {
      const channel = asString(item.channel, 80);
      if (!channel) return null;
      return { channel, fit: asString(item.fit, 30) ?? 'medium', notes: asString(item.notes, 600) ?? '' };
    })
    .filter((item): item is SalesChannelFit => item !== null);
}

function parseKpis(value: unknown): Kpi[] {
  return asRecordArray(value, 8)
    .map((item) => {
      const name = asString(item.name, 160);
      if (!name) return null;
      return { name, target: asString(item.target, 160) ?? '', why: asString(item.why, 500) ?? '' };
    })
    .filter((item): item is Kpi => item !== null);
}

function parseExperiments(value: unknown): ValidationExperiment[] {
  return asRecordArray(value, 6)
    .map((item) => {
      const title = asString(item.title, 200);
      if (!title) return null;
      const numericCost = asNumber(item.cost);
      const textCost = asString(item.cost, 100);
      return {
        title,
        hypothesis: asString(item.hypothesis, 800) ?? '',
        method: asString(item.method, 1200) ?? '',
        cost: numericCost !== undefined ? Math.max(0, numericCost) : (textCost ?? ''),
        durationDays: clamp(Math.round(asNumber(item.durationDays) ?? 7), 1, 90),
        successCriteria: asString(item.successCriteria, 600) ?? '',
      };
    })
    .filter((item): item is ValidationExperiment => item !== null);
}

function parsePlan(value: unknown): PlanWeek[] {
  return asRecordArray(value, 6)
    .map((item, index) => {
      const focus = asString(item.focus, 200);
      if (!focus) return null;
      return {
        week: Math.max(1, Math.round(asNumber(item.week) ?? index + 1)),
        focus,
        tasks: asStringList(item.tasks, 8),
        deliverable: asString(item.deliverable, 400) ?? '',
      };
    })
    .filter((item): item is PlanWeek => item !== null)
    .sort((a, b) => a.week - b.week);
}

function parseCogsDraft(value: unknown): Partial<CogsDraft> | undefined {
  const draft = asRecord(value);
  if (!draft) return undefined;
  const result: Partial<CogsDraft> = {};

  const ingredientRows = Array.isArray(draft.ingredients) ? draft.ingredients : [];
  const ingredients: Ingredient[] = [];
  for (const row of ingredientRows) {
    if (!isRecord(row)) continue;
    const name = asString(row.name, 120);
    const qty = asNumber(row.qtyPerPortion);
    const packPrice = asNumber(row.packPrice);
    const packSize = asNumber(row.packSize);
    if (!name || qty === undefined || packPrice === undefined || packSize === undefined) continue;
    if (qty <= 0 || packPrice < 0 || packSize <= 0) continue;
    ingredients.push({
      id: `ai-ingredient-${ingredients.length + 1}`,
      name,
      qtyPerPortion: Math.max(0, qty),
      unit: asString(row.unit, 24) ?? 'gram',
      packPrice: Math.max(0, packPrice),
      packSize: Math.max(0.0001, packSize),
      packUnit: asString(row.packUnit, 24) ?? 'gram',
    });
    if (ingredients.length >= 15) break;
  }
  result.ingredients = ingredients;
  result.assumptions = asStringList(draft.assumptions, 8);

  const categoryLabel = asString(draft.categoryLabel, 120);
  if (categoryLabel) result.categoryLabel = categoryLabel;

  const numberFields: [keyof Pick<CogsDraft,
    'packagingCostPerPortion' | 'laborCostPerPortion' | 'utilityCostPerPortion' | 'overheadCostPerPortion' |
    'wastagePct' | 'platformFeePct' | 'otherVariablePct' | 'targetMarginPct'>, number, number][] = [
    ['packagingCostPerPortion', 0, Number.MAX_SAFE_INTEGER],
    ['laborCostPerPortion', 0, Number.MAX_SAFE_INTEGER],
    ['utilityCostPerPortion', 0, Number.MAX_SAFE_INTEGER],
    ['overheadCostPerPortion', 0, Number.MAX_SAFE_INTEGER],
    ['wastagePct', 0, 30],
    ['platformFeePct', 0, 45],
    ['otherVariablePct', 0, 20],
    ['targetMarginPct', 5, 80],
  ];
  for (const [key, min, max] of numberFields) {
    const parsed = asNumber(draft[key]);
    if (parsed !== undefined) (result as Record<string, unknown>)[key] = clamp(parsed, min, max);
  }

  const fixed = asRecord(draft.fixedCostsMonthly);
  if (fixed) {
    const fixedResult: NonNullable<CogsDraft['fixedCostsMonthly']> = {};
    for (const key of ['rent', 'salaries', 'utilities', 'equipmentDepreciation', 'marketing', 'other'] as const) {
      const parsed = asNumber(fixed[key]);
      if (parsed !== undefined) fixedResult[key] = Math.max(0, parsed);
    }
    result.fixedCostsMonthly = fixedResult;
  }

  const units = asRecord(draft.unitsPerDay);
  if (units) {
    const unitsResult: NonNullable<CogsDraft['unitsPerDay']> = {};
    for (const key of ['conservative', 'base', 'optimistic'] as const) {
      const parsed = asNumber(units[key]);
      if (parsed !== undefined) unitsResult[key] = clamp(parsed, 0, 10_000);
    }
    result.unitsPerDay = unitsResult;
  }

  result.notes = asString(draft.notes, 800);
  return result;
}

/** Parse, validate, and sanitize an AI JSON answer into an AiAnalysis object. */
export function parseAiAnalysis(text: string): AiAnalysis {
  const extracted = extractJson(text);
  if (!isRecord(extracted)) throw new LlmError('validation', 'The AI answer must be a JSON object.');

  const output: AiAnalysis = {};
  const executiveSummary = asString(extracted.executiveSummary, 3000);
  if (executiveSummary) output.executiveSummary = executiveSummary;

  const trend = asRecord(extracted.trend);
  if (trend) {
    const score = asNumber(trend.score);
    const verdict = asString(trend.verdict, 1200);
    const stage = asString(trend.stage, 40);
    output.trend = {
      ...(score !== undefined ? { score: clamp(Math.round(score), 0, 100) } : {}),
      ...(verdict ? { verdict } : {}),
      ...(stage ? { stage } : {}),
      drivers: parseDrivers(trend.drivers),
      risks: parseRisks(trend.risks),
      opportunities: asStringList(trend.opportunities, 8),
    };
  }

  const buyers = asRecord(extracted.buyers);
  if (buyers) {
    const personas = parsePersonas(buyers.personas);
    const primaryPersona = asString(buyers.primaryPersona, 140);
    const sizingNote = asString(buyers.sizingNote, 1500);
    output.buyers = {
      personas,
      ...(primaryPersona ? { primaryPersona } : {}),
      ...(sizingNote ? { sizingNote } : {}),
    };
  }

  const positioning = asRecord(extracted.positioning);
  if (positioning) {
    output.positioning = {
      ...(asString(positioning.valueProposition, 1200) ? { valueProposition: asString(positioning.valueProposition, 1200)! } : {}),
      differentiators: asStringList(positioning.differentiators, 8),
      menuIdeas: parseMenuIdeas(positioning.menuIdeas),
      brandingIdeas: asStringList(positioning.brandingIdeas, 8),
      salesChannels: parseChannels(positioning.salesChannels),
    };
  }

  const pricing = asRecord(extracted.pricing);
  if (pricing) {
    const recommendedPrice = asNumber(pricing.recommendedPrice);
    const priceMin = asNumber(pricing.priceMin);
    const priceMax = asNumber(pricing.priceMax);
    const psychologicalPrice = asNumber(pricing.psychologicalPrice);
    output.pricing = {
      ...(asString(pricing.strategy, 400) ? { strategy: asString(pricing.strategy, 400)! } : {}),
      ...(recommendedPrice !== undefined ? { recommendedPrice: Math.max(0, recommendedPrice) } : {}),
      ...(priceMin !== undefined ? { priceMin: Math.max(0, priceMin) } : {}),
      ...(priceMax !== undefined ? { priceMax: Math.max(0, priceMax) } : {}),
      ...(asString(pricing.rationale, 2000) ? { rationale: asString(pricing.rationale, 2000)! } : {}),
      ...(psychologicalPrice !== undefined ? { psychologicalPrice: Math.max(0, psychologicalPrice) } : {}),
      bundleIdeas: asStringList(pricing.bundleIdeas, 6),
      ...(asString(pricing.competitorBandNote, 1200) ? { competitorBandNote: asString(pricing.competitorBandNote, 1200)! } : {}),
    };
  }

  const cogsDraft = parseCogsDraft(extracted.cogsDraft);
  if (cogsDraft) output.cogsDraft = cogsDraft;

  const location = asRecord(extracted.location);
  if (location) {
    const topDistricts = asRecordArray(location.topDistricts, 6)
      .map((item) => {
        const name = asString(item.name, 140);
        if (!name) return null;
        return {
          name,
          reason: asString(item.reason, 1000) ?? '',
          suggestedMicroLocations: asStringList(item.suggestedMicroLocations, 6),
          watchouts: asStringList(item.watchouts, 5),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
    output.location = {
      topDistricts,
      ...(asString(location.strategyNote, 1200) ? { strategyNote: asString(location.strategyNote, 1200)! } : {}),
      ...(asString(location.channelFit, 800) ? { channelFit: asString(location.channelFit, 800)! } : {}),
    };
  }

  const financial = asRecord(extracted.financialNotes);
  if (financial) {
    output.financialNotes = {
      assumptions: asStringList(financial.assumptions, 10),
      kpis: parseKpis(financial.kpis),
      risks: asStringList(financial.risks, 8),
    };
  }

  const validation = asRecord(extracted.validation);
  if (validation) {
    output.validation = {
      experiments: parseExperiments(validation.experiments),
      thirtyDayPlan: parsePlan(validation.thirtyDayPlan),
    };
  }

  const sourceInsights: SourceInsight[] = asRecordArray(extracted.sourceInsights, 10)
    .map((item) => ({ sourceId: asString(item.sourceId, 20) ?? '', insight: asString(item.insight, 600) ?? '' }))
    .filter((item) => item.sourceId && item.insight);
  output.sourceInsights = sourceInsights;

  const confidence = parseConfidence(extracted.confidence);
  if (confidence) output.confidence = confidence;
  output.dataGaps = asStringList(extracted.dataGaps, 8);
  return output;
}

export { asStringArray };
