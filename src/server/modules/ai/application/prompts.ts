import type { CostModelInput, IdeaBrief, LocationResult, ResearchBundle, ResearchSignal } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';
import { truncate } from '~/shared/format';
import type { ChatMessage } from '~/server/modules/ai/domain/types';

export interface AnalysisPromptInput {
  brief: IdeaBrief;
  template: BusinessTemplate;
  research: ResearchBundle;
  location: LocationResult;
  baseCostModel: CostModelInput;
  baseVariableCost: number;
}

const SCHEMA_OUTLINE = `{
  "executiveSummary": string,
  "trend": {
    "score": number (0-100),
    "verdict": string,
    "stage": "Emerging" | "Growing" | "Mature" | "Declining",
    "drivers": [{ "title": string, "detail": string, "sourceIds": string[] }],
    "risks": [{ "title": string, "severity": "low"|"medium"|"high", "detail": string, "mitigation": string }],
    "opportunities": string[]
  },
  "buyers": {
    "personas": [{ "name": string, "segment": string, "ageRange": string, "description": string, "needs": string[], "buyingTriggers": string[], "priceSensitivity": "low"|"medium"|"high", "whereToFind": string[], "estimatedSharePct": number }],
    "primaryPersona": string,
    "sizingNote": string
  },
  "positioning": {
    "valueProposition": string,
    "differentiators": string[],
    "offerIdeas": [{ "name": string, "description": string, "price": number, "role": string }],
    "brandingIdeas": string[],
    "salesChannels": [{ "channel": string, "fit": "high"|"medium"|"low", "notes": string }]
  },
  "pricing": {
    "strategy": string,
    "recommendedPrice": number,
    "priceMin": number,
    "priceMax": number,
    "rationale": string,
    "psychologicalPrice": number,
    "bundleIdeas": string[],
    "competitorBandNote": string
  },
  "costModelDraft": {
    "categoryLabel": string,
    "costItems": [{ "name": string, "qtyPerUnit": number, "unit": string, "packPrice": number, "packSize": number, "packUnit": string }],
    "packagingCostPerUnit": number,
    "laborCostPerUnit": number,
    "utilityCostPerUnit": number,
    "overheadCostPerUnit": number,
    "wastagePct": number,
    "platformFeePct": number,
    "otherVariablePct": number,
    "targetMarginPct": number,
    "fixedCostsMonthly": { "rent": number, "salaries": number, "utilities": number, "equipmentDepreciation": number, "marketing": number, "other": number },
    "unitsPerDay": { "conservative": number, "base": number, "optimistic": number },
    "notes": string,
    "assumptions": string[]
  },
  "location": {
    "topAreas": [{ "name": string, "reason": string, "suggestedMicroLocations": string[], "watchouts": string[] }],
    "strategyNote": string,
    "channelFit": string
  },
  "financialNotes": {
    "assumptions": string[],
    "kpis": [{ "name": string, "target": string, "why": string }],
    "risks": string[]
  },
  "validation": {
    "experiments": [{ "title": string, "hypothesis": string, "method": string, "cost": number, "durationDays": number, "successCriteria": string }],
    "thirtyDayPlan": [{ "week": number, "focus": string, "tasks": string[], "deliverable": string }]
  },
  "sourceInsights": [{ "sourceId": string, "insight": string }],
  "confidence": "low"|"medium"|"high",
  "dataGaps": string[]
}`;

function compactSignals(signals: ResearchSignal[], max = 28): unknown[] {
  return signals.slice(0, max).map((signal) => ({
    id: signal.id,
    sourceId: signal.sourceId,
    sourceName: signal.sourceName,
    type: signal.type,
    title: truncate(signal.title, 170),
    snippet: signal.snippet ? truncate(signal.snippet, 260) : undefined,
    publishedAt: signal.publishedAt,
    url: signal.url,
    relevance: signal.relevance,
  }));
}

export function buildAnalysisMessages(input: AnalysisPromptInput): ChatMessage[] {
  const { brief, template, research, location, baseCostModel, baseVariableCost } = input;
  const candidateAreas = brief.areas && brief.areas.length > 0 ? brief.areas : [brief.location];

  const system = `You are MarketPilot, a pragmatic and honest business analyst for small businesses and founders anywhere.

MANDATORY RULES:
1. Reply with ONE valid JSON object matching the schema. No markdown, no preamble, no closing text.
2. Write ALL content in clear, specific, actionable English. Avoid filler and generic advice.
3. Stay grounded: use only facts from the RESEARCH DATA provided. Never invent statistics, place names, or URLs. If evidence is thin, say so in dataGaps and lower confidence.
4. When referencing sources, use ONLY signal IDs that exist in the RESEARCH SIGNALS list (e.g. "s3") in drivers[].sourceIds and sourceInsights[].sourceId.
5. location.topAreas: choose up to 3 candidate areas from the LOCATION SCORES result. Names must match one of the candidate areas provided (${candidateAreas.join('; ')}). Explain each choice using scores or observations, and fill suggestedMicroLocations with realistic streets, landmarks, or sub-areas for that area.
6. All money amounts must be JSON NUMBERS in the user's local currency, e.g. 29 or 1290 — never strings with currency symbols or thousands separators.
7. costModelDraft is an actual cost estimate for this user's idea: 4–8 main cost items using qtyPerUnit/unit plus packPrice/packSize/packUnit (e.g. 250 ml from a 1 liter pack at 4 → {"name":"Packaging","qtyPerUnit":250,"unit":"ml","packPrice":4,"packSize":1,"packUnit":"l"}). Supported unit families: mass (mg, g, kg, oz, lb), volume (ml, l), count (unit / pcs / serving / set / sheet / pack). Make quantity units compatible with packUnit.
8. The recommended price must be consistent with unit economics and business-model benchmarks. If the user's target price is too low for a healthy margin, still respect it as the selling price but explain the risk in pricing.rationale and financialNotes.risks.
9. Fill every schema field. Include at least 3 personas, 3–5 drivers/risks, 3–4 offerIdeas, 3–5 validation experiments, a 4-week plan, and 5–6 KPIs. Be concise but sharp.`;

  const user = `=== USER BRIEF ===
${JSON.stringify(
  {
    idea: brief.idea,
    templateId: template.id,
    templateLabel: template.label,
    location: brief.location,
    regionCode: brief.regionCode,
    candidateAreas,
    startingBudget: brief.budget,
    targetSellingPrice: brief.targetPrice ?? null,
    salesChannels: brief.channels,
    notes: brief.notes || null,
  },
  null,
  2,
)}

=== BUSINESS TEMPLATE BENCHMARK (starting reference; refine for the specific idea) ===
${JSON.stringify(
  {
    label: template.label,
    description: template.description,
    priceBand: template.priceBand,
    suggestedPrice: template.suggestedPrice,
    targetMarginPct: template.targetMarginPct,
    offerIdeas: template.offerIdeas,
    differentiators: template.differentiators,
    defaultPersonas: template.personas.map((persona) => ({
      name: persona.name,
      segment: persona.segment,
      ageRange: persona.ageRange,
      priceSensitivity: persona.priceSensitivity,
    })),
  },
  null,
  2,
)}

=== RESEARCH SIGNALS (${research.signals.length} signals, showing up to 28) ===
${JSON.stringify(compactSignals(research.signals, 28), null, 1)}

=== GOOGLE TRENDS (region ${research.regionCode}) ===
${JSON.stringify(
  {
    status: research.trendsStatus,
    regionCode: research.regionCode,
    momentum: research.momentum,
    trendingTopics: research.trendKeywords.slice(0, 20),
    topSignalKeywords: research.topKeywords.slice(0, 12),
    researchNotes: research.notes,
  },
  null,
  2,
)}

=== LOCATION OBSERVATIONS ===
${JSON.stringify(research.locationObservations ?? {}, null, 1)}

=== LOCATION SCORES (deterministic engine, ${location.rows.length} candidate areas) ===
${JSON.stringify(
  {
    location: location.location,
    channelFocus: location.focusLabel,
    weights: location.weights,
    osmStatus: location.osmStatus,
    dataNotes: location.dataNotes,
    topAreas: location.rows.slice(0, 10).map((row) => ({
      rank: row.rank,
      name: row.name,
      score: row.score,
      tier: row.tier,
      components: row.components,
      rawObservation: row.raw,
      strengths: row.strengths,
      watchouts: row.watchouts,
      rationale: row.rationale,
    })),
  },
  null,
  2,
)}

=== BASELINE COST MODEL DRAFT (from the business template; refine with cost items and prices for this idea) ===
${JSON.stringify({ estimatedCostItemTotalPerUnit: baseVariableCost, ...baseCostModel }, null, 2)}

=== REQUIRED JSON SCHEMA ===
${SCHEMA_OUTLINE}

Return only the valid JSON object following the schema above.`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}
