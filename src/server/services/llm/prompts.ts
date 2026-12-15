import type { CogsInput, IdeaBrief, LocationResult, ResearchBundle, ResearchSignal } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { BANDUNG_CITY, BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { truncate } from '~/shared/format';
import type { ChatMessage } from '~/server/services/llm/client';

export interface AnalysisPromptInput {
  brief: IdeaBrief;
  category: CategoryTemplate;
  research: ResearchBundle;
  location: LocationResult;
  baseCogs: CogsInput;
  baseIngredientCost: number;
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
    "menuIdeas": [{ "name": string, "description": string, "price": number, "role": string }],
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
  "cogsDraft": {
    "categoryLabel": string,
    "ingredients": [{ "name": string, "qtyPerPortion": number, "unit": string, "packPrice": number, "packSize": number, "packUnit": string }],
    "packagingCostPerPortion": number,
    "laborCostPerPortion": number,
    "utilityCostPerPortion": number,
    "overheadCostPerPortion": number,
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
    "topDistricts": [{ "name": string, "reason": string, "suggestedMicroLocations": string[], "watchouts": string[] }],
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
  const { brief, category, research, location, baseCogs, baseIngredientCost } = input;

  const system = `You are PasarPilot, a pragmatic and honest food & beverage business analyst for small businesses in Indonesia, focused on Bandung City, West Java.

MANDATORY RULES:
1. Reply with ONE valid JSON object matching the schema. No markdown, no preamble, no closing text.
2. Write ALL content in clear, specific, actionable English. Avoid filler and generic advice.
3. Stay grounded: use only facts from the RESEARCH DATA provided. Never invent statistics, place names, or URLs. If evidence is thin, say so in dataGaps and lower confidence.
4. When referencing sources, use ONLY signal IDs that exist in the RESEARCH SIGNALS list (e.g. "s3") in drivers[].sourceIds and sourceInsights[].sourceId.
5. location.topDistricts: choose 3–5 districts from the LOCATION SCORES result. Names must match one of the 30 Bandung City districts provided. Explain each choice using scores, population, or district character, and fill suggestedMicroLocations with realistic streets or landmarks for that district (you may use the hotspots list).
6. All money amounts must be JSON NUMBERS in Indonesian Rupiah (IDR), e.g. 21000 — not "IDR 21,000" or "21.000".
7. cogsDraft is an actual cost estimate for this user's idea: 4–8 main ingredients using qtyPerPortion/unit plus packPrice/packSize/packUnit (e.g. 130 gram chicken from a 1 kg pack at IDR 42,000 → {"name":"Chicken fillet","qtyPerPortion":130,"unit":"gram","packPrice":42000,"packSize":1,"packUnit":"kg"}). Supported unit families: gram, kg, ons (mass); ml, liter (volume); pcs / portion / sheet / egg-style count units. Make qty units compatible with packUnit.
8. The recommended price must be consistent with COGS and category benchmarks. If the user's target price is too low for a healthy margin, still respect it as the selling price but explain the risk in pricing.rationale and financialNotes.risks.
9. Fill every schema field. Include at least 3 personas, 3–5 drivers/risks, 3–4 menuIdeas, 3–5 validation experiments, a 4-week plan, and 5–6 KPIs. Be concise but sharp.`;

  const user = `=== USER BRIEF ===
${JSON.stringify(
    {
      idea: brief.idea,
      categoryId: category.id,
      categoryLabel: category.label,
      city: brief.city,
      startingBudget: brief.budget,
      targetSellingPrice: brief.targetPrice ?? null,
      salesChannels: brief.channels,
      notes: brief.notes || null,
    },
    null,
    2,
  )}

=== CATEGORY BENCHMARK (starting reference; refine for the specific idea) ===
${JSON.stringify(
    {
      label: category.label,
      description: category.description,
      priceBand: category.priceBand,
      suggestedPrice: category.suggestedPrice,
      targetMarginPct: category.targetMarginPct,
      menuIdeas: category.menuIdeas,
      differentiators: category.differentiators,
      defaultPersonas: category.personas.map((persona) => ({
        name: persona.name,
        segment: persona.segment,
        ageRange: persona.ageRange,
        priceSensitivity: persona.priceSensitivity,
      })),
    },
    null,
    2,
  )}

=== OFFICIAL BANDUNG CITY DATA ===
${JSON.stringify(
    {
      city: BANDUNG_CITY.name,
      province: BANDUNG_CITY.province,
      population2024: BANDUNG_CITY.population2024,
      growth2024Pct: BANDUNG_CITY.growthPct,
      districtCount: BANDUNG_CITY.districtCount,
      source: BANDUNG_CITY.populationSource,
      note: BANDUNG_CITY.populationNote,
      districts30: BANDUNG_DISTRICTS.map((district) => district.name),
    },
    null,
    2,
  )}

=== RESEARCH SIGNALS (${research.signals.length} signals, showing up to 28) ===
${JSON.stringify(compactSignals(research.signals, 28), null, 1)}

=== GOOGLE TRENDS (geo ID) ===
${JSON.stringify(
    {
      status: research.trendsStatus,
      momentum: research.momentum,
      trendingTopics: research.trendKeywords.slice(0, 20),
      topSignalKeywords: research.topKeywords.slice(0, 12),
      researchNotes: research.notes,
    },
    null,
    2,
  )}

=== LOCATION SCORES (deterministic engine, 30 districts) ===
${JSON.stringify(
    {
      channelFocus: location.focusLabel,
      weights: location.weights,
      osmStatus: location.osmStatus,
      dataNotes: location.dataNotes,
      top10: location.rows.slice(0, 10).map((row) => ({
        rank: row.rank,
        name: row.name,
        score: row.score,
        tier: row.tier,
        population2024: row.population2024,
        growthPct: row.growthPct,
        character: row.character,
        hotspots: row.hotspots,
        components: row.components,
        strengths: row.strengths,
        notes: row.watchouts,
        rawIndices: row.raw,
      })),
    },
    null,
    2,
  )}

=== BASELINE COGS DRAFT (from the category template; refine with ingredients and prices for this idea) ===
${JSON.stringify({ estimatedIngredientCostPerPortion: baseIngredientCost, ...baseCogs }, null, 2)}

=== REQUIRED JSON SCHEMA ===
${SCHEMA_OUTLINE}

Return only the valid JSON object following the schema above.`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}
