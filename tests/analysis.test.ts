import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createContainer } from '~/server/container';
import { closeDatabase, openDatabase, type Db } from '~/server/kernel/database';
import { InputError, matchAreaName, normalizeBrief, type AnalyzeInput } from '~/server/modules/analysis';
import { marginScoreFromGrossMargin } from '~/shared/economics';
import type { LlmSettings } from '~/shared/types';

const BRIEF = {
  idea: 'Open a neighborhood bike repair shop with same-day service',
  categoryId: 'local-services',
  location: 'Portland, Oregon',
  regionCode: 'US',
  budget: 10_000,
  channels: ['in-person', 'online', 'delivery'],
  areas: ['Downtown Portland', 'Alberta Arts District'],
};

function analyzeLocal(db: Db, input: AnalyzeInput) {
  return createContainer({ db, env: {}, offline: true }).analysis.execute(input);
}

function assertFiniteDeep(value: unknown): void {
  if (typeof value === 'number') {
    expect(Number.isFinite(value)).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach(assertFiniteDeep);
    return;
  }
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value)) assertFiniteDeep(nested);
  }
}

describe('normalizeBrief', () => {
  test('sanitizes fields, accepts any location, and auto-detects the template', () => {
    const brief = normalizeBrief({
      idea: '  Build a subscription software dashboard for small clinics  ',
      categoryId: 'auto',
      location: '  Austin,   Texas ',
      regionCode: 'us',
      budget: '5000',
      targetPrice: '29',
      channels: ['online', 'delivery', 'unknown-channel'],
      areas: [' Downtown ', 'downtown', 'North Side', ''],
      notes: '  Important note  ',
      manualSignals: [{ text: 'Review: great tool', url: 'javascript:alert(1)' }, { url: 'https://example.com/review' }],
    });
    expect(brief.idea).toBe('Build a subscription software dashboard for small clinics');
    expect(brief.categoryId).toBe('saas');
    expect(brief.location).toBe('Austin, Texas');
    expect(brief.regionCode).toBe('US');
    expect(brief.budget).toBe(5000);
    expect(brief.targetPrice).toBe(29);
    expect(brief.channels).toEqual(['online', 'delivery']);
    expect(brief.areas).toEqual(['Downtown', 'North Side']);
    expect(brief.notes).toBe('Important note');
    expect(brief.manualSignals).toHaveLength(2);
    expect(brief.manualSignals?.[0]?.url).toBeUndefined();
    expect(brief.manualSignals?.[1]?.url).toBe('https://example.com/review');
  });

  test('applies generic defaults and rejects invalid input', () => {
    const brief = normalizeBrief({
      idea: 'Offer bookkeeping and advisory services for studios',
      location: 'Toronto, Canada',
      budget: -50,
      channels: [],
    });
    expect(brief.categoryId).toBe('professional-services');
    expect(brief.regionCode).toBe('US');
    expect(brief.channels).toEqual(['online', 'in-person', 'delivery']);
    expect(brief.budget).toBe(0);
    expect(brief.areas).toBeUndefined();
    expect(() => normalizeBrief({ idea: ' ' })).toThrow(InputError);
    expect(() => normalizeBrief({ idea: 'Open a bike repair shop' })).toThrow(/location/i);
    expect(() => normalizeBrief({ idea: 'Open a bike repair shop', location: '  ' })).toThrow(/location/i);
    expect(() => normalizeBrief({ idea: 'Open a bike repair shop', location: 'Portland', regionCode: 'USA' })).toThrow(
      /Region code/i,
    );
    expect(() => normalizeBrief(null)).toThrow(InputError);
  });
});

describe('area name matching', () => {
  const rows = [
    { id: 'downtown-portland', name: 'Downtown Portland' },
    { id: 'alberta-arts-district', name: 'Alberta Arts District' },
  ];

  test('matches loose AI spellings and rejects unknown places', () => {
    expect(matchAreaName('Downtown Portland', rows)?.id).toBe('downtown-portland');
    expect(matchAreaName('Downtown, Portland', rows)?.id).toBe('downtown-portland');
    expect(matchAreaName('downtown portland', rows)?.id).toBe('downtown-portland');
    expect(matchAreaName('Alberta Arts', rows)?.id).toBe('alberta-arts-district');
    expect(matchAreaName('Kecamatan Fiktif', rows)).toBeUndefined();
    expect(matchAreaName('Nowhere Place', rows)).toBeUndefined();
  });
});

describe('analyzeIdea in local mode (offline research)', () => {
  let db: Db;
  beforeAll(() => {
    db = openDatabase(':memory:');
  });
  afterAll(() => closeDatabase(db));

  test('produces a complete internally consistent report without an API key', async () => {
    const report = await analyzeLocal(db, { brief: BRIEF, settings: null });

    expect(report.engine).toBe('local');
    expect(report.ai.status).toBe('local');
    expect(report.brief.categoryId).toBe('local-services');
    expect(report.brief.location).toBe('Portland, Oregon');
    expect(report.research.signals).toHaveLength(0);
    expect(report.research.locationObservations).toBeUndefined();
    expect(report.sourcesUsed).toHaveLength(6);
    expect(report.sourcesUsed.find((source) => source.id === 'google-news')?.status).toBe('skipped');
    expect(report.sourcesUsed.find((source) => source.id === 'world-bank')?.status).toBe('ok');

    // Scores
    expect(report.scores.overall).toBeGreaterThan(0);
    expect(report.scores.overall).toBeLessThanOrEqual(100);
    expect(report.scores.trend).toBe(report.trend.score);
    expect(report.scores.location).toBe(report.location.top[0]!.score);
    const expectedOverall = Math.round(
      0.4 * report.scores.trend +
        0.35 * report.scores.location +
        0.25 * marginScoreFromGrossMargin(report.economics.result.grossMarginPct),
    );
    expect(report.scores.overall).toBe(expectedOverall);
    expect(report.scores.label.length).toBeGreaterThan(3);

    // Locations
    expect(report.location.rows).toHaveLength(2);
    expect(report.location.top).toHaveLength(2);
    expect(report.location.rows.every((row) => row.components.marketActivity === 50)).toBe(true);
    expect(report.location.rows.every((row) => row.tier === 'Worth exploring')).toBe(true);
    expect(report.location.osmStatus).toBe('fallback');
    expect(report.location.aiPicks).toBeUndefined();
    expect(report.location.aiStrategyNote?.length).toBeGreaterThan(30);

    // Pricing and unit economics consistency
    const result = report.economics.result;
    expect(report.pricing.recommendedPrice).toBe(result.sellingPrice);
    expect(report.economics.input.sellingPrice).toBe(result.sellingPrice);
    expect(result.sellingPrice).toBeGreaterThanOrEqual(50);
    expect(result.sellingPrice).toBeLessThanOrEqual(85);
    expect(result.directCostPerUnit).toBeGreaterThan(0);
    expect(result.grossProfitPerUnit).toBeCloseTo(result.sellingPrice - result.directCostPerUnit, 6);
    expect(result.netProfitPerUnit).toBeCloseTo(result.sellingPrice - result.directCostPerUnit - result.feesPerUnit, 6);
    expect(result.fixedCostsMonthlyTotal).toBe(1400);
    const base = result.scenarios.find((scenario) => scenario.key === 'base')!;
    expect(base.unitsPerDay).toBe(7);
    expect(base.unitsPerMonth).toBe(182);
    expect(base.profitMonthly).toBeCloseTo(
      base.revenueMonthly - base.directCostsMonthly - base.feesMonthly - base.fixedMonthly,
      6,
    );
    expect(result.costBreakdown.every((item) => item.costPerUnit > 0)).toBe(true);
    expect(report.economics.draftAssumptions.length).toBeGreaterThan(0);

    // Narrative sections
    expect(report.executiveSummary).toContain('bike repair shop');
    expect(report.executiveSummary).toContain(String(report.scores.overall));
    expect(report.trend.drivers.length).toBeGreaterThanOrEqual(2);
    expect(report.trend.risks.length).toBeGreaterThanOrEqual(2);
    expect(report.buyers.personas).toHaveLength(3);
    expect(report.buyers.sizingNote).toContain('Portland, Oregon');
    expect(report.buyers.marketContext.location).toBe('Portland, Oregon');
    expect(report.buyers.marketContext.topArea).toBe('Downtown Portland');
    expect(report.buyers.marketContext.topAreaScore).toBe(50);
    expect(report.positioning.offerIdeas.length).toBeGreaterThanOrEqual(3);
    expect(report.positioning.salesChannels.find((channel) => channel.channel === 'Delivery')?.fit).toBe('high');
    expect(report.positioning.salesChannels.find((channel) => channel.channel === 'Partnerships')?.fit).toBe('low');
    expect(report.pricing.rationale).toContain('Direct cost');
    expect(report.pricing.competitorBandNote).toContain('Reference price ranges');
    expect(report.validation.experiments).toHaveLength(4);
    expect(report.validation.thirtyDayPlan).toHaveLength(4);
    expect(report.financialNotes.kpis.length).toBeGreaterThanOrEqual(5);
    expect(report.financialNotes.risks.length).toBeGreaterThan(0);
    expect(report.confidence).toBe('low');
    expect(report.dataGaps.length).toBeGreaterThan(0);
    expect(report.warnings).toEqual([]);
    expect(report.meta.version).toBe('0.2.0');
    assertFiniteDeep(report);
    expect(JSON.stringify(report)).not.toContain('NaN');
  });

  test('honours a user target price and surfaces warnings for thin margins', async () => {
    const report = await analyzeLocal(db, { brief: { ...BRIEF, targetPrice: 45 } });
    expect(report.pricing.recommendedPrice).toBe(45);
    expect(report.economics.result.sellingPrice).toBe(45);
    expect(report.economics.result.grossMarginPct).toBeLessThan(45);

    const tooCheap = await analyzeLocal(db, { brief: { ...BRIEF, targetPrice: 10 } });
    expect(tooCheap.pricing.recommendedPrice).toBe(10);
    expect(tooCheap.economics.result.isValid).toBe(true);
    expect(tooCheap.warnings.some((warning) => warning.includes('below direct cost per unit'))).toBe(true);
    expect(tooCheap.scores.overall).toBeLessThan(report.scores.overall);
  });

  test('manual signals flow into research, source insights, and trend drivers', async () => {
    const report = await analyzeLocal(db, {
      brief: {
        ...BRIEF,
        manualSignals: [{ text: 'Local customer note: same-day bike repair is hard to find near downtown Portland.' }],
      },
    });
    expect(report.research.signals).toHaveLength(1);
    expect(report.research.signals[0]!.id).toBe('s1');
    expect(report.sourceInsights[0]!.sourceId).toBe('s1');
    expect(report.trend.drivers.some((driver) => driver.sourceIds.includes('s1'))).toBe(true);
    expect(report.sourcesUsed.find((source) => source.id === 'manual')?.count).toBe(1);
  });

  test('progress events fire in order for SSE clients', async () => {
    const events: string[] = [];
    await analyzeLocal(db, {
      brief: BRIEF,
      onProgress: (event) => {
        events.push(`${event.stage}:${event.status}`);
      },
    });
    expect(events[0]).toBe('signals:active');
    expect(events[events.length - 1]).toBe('finalize:done');
    for (const stage of ['signals', 'location', 'ai', 'calc', 'finalize']) {
      expect(events).toContain(`${stage}:active`);
      expect(events).toContain(`${stage}:done`);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* Mock AI provider integration                                               */
/* -------------------------------------------------------------------------- */

const MOCK_AI_BASE: Record<string, unknown> = {
  executiveSummary:
    'AI TEST SUMMARY: a strong opportunity for a neighborhood bike repair shop in Portland with same-day service.',
  trend: {
    score: 77,
    verdict: 'AI: positive momentum from signals and trends.',
    stage: 'Growing',
    drivers: [{ title: 'AI driver', detail: 'Driver detail from AI.', sourceIds: ['s1', 's404'] }],
    risks: [{ title: 'AI risk', severity: 'medium', detail: 'Risk detail.', mitigation: 'AI mitigation.' }],
    opportunities: ['AI opportunity 1', 'AI opportunity 2'],
  },
  buyers: {
    personas: [
      {
        name: 'AI Persona',
        segment: 'Commuters',
        ageRange: '25–40',
        description: 'AI persona description.',
        needs: ['Fast service', 'Fair price'],
        buyingTriggers: ['Bike breakdown'],
        priceSensitivity: 'medium',
        whereToFind: ['Commuter routes'],
        estimatedSharePct: 60,
      },
    ],
    primaryPersona: 'AI Persona',
    sizingNote: 'Market size note from AI.',
  },
  positioning: {
    valueProposition: 'AI value proposition',
    differentiators: ['AI differentiator'],
    offerIdeas: [{ name: 'AI offer', description: 'AI offer description', price: 55, role: 'Signature' }],
    brandingIdeas: ['AI brand idea'],
    salesChannels: [{ channel: 'Online', fit: 'high', notes: 'AI channel note' }],
  },
  pricing: {
    strategy: 'AI pricing strategy',
    recommendedPrice: 55,
    priceMin: 48,
    priceMax: 65,
    rationale: 'AI rationale',
    psychologicalPrice: 54,
    bundleIdeas: ['AI bundle'],
    competitorBandNote: 'AI band note',
  },
  costModelDraft: {
    costItems: [
      { name: 'AI parts', qtyPerUnit: 1, unit: 'unit', packPrice: 14, packSize: 1, packUnit: 'unit' },
      { name: 'AI consumables', qtyPerUnit: 250, unit: 'ml', packPrice: 8, packSize: 1, packUnit: 'l' },
    ],
    packagingCostPerUnit: 1.5,
    laborCostPerUnit: 12,
    utilityCostPerUnit: 0.5,
    overheadCostPerUnit: 2,
    wastagePct: 3,
    platformFeePct: 5,
    otherVariablePct: 1,
    targetMarginPct: 42,
    fixedCostsMonthly: { rent: 500 },
    unitsPerDay: { conservative: 3, base: 8, optimistic: 16 },
    notes: 'AI note',
    assumptions: ['AI assumption'],
  },
  location: {
    topAreas: [
      {
        name: 'Downtown, Portland',
        reason: 'AI Downtown reason',
        suggestedMicroLocations: ['SW 5th Ave'],
        watchouts: ['AI rent warning'],
      },
      { name: 'Nowhere Place', reason: 'Invalid place' },
    ],
    strategyNote: 'AI location strategy',
    channelFit: 'AI channel fit',
  },
  financialNotes: {
    assumptions: ['AI financial assumption'],
    kpis: [{ name: 'AI KPI', target: '90%', why: 'Because AI says so' }],
    risks: ['AI financial risk'],
  },
  validation: {
    experiments: [
      {
        title: 'AI experiment',
        hypothesis: 'AI hypothesis',
        method: 'AI method',
        cost: 40,
        durationDays: 4,
        successCriteria: 'AI criteria',
      },
    ],
    thirtyDayPlan: [{ week: 1, focus: 'AI focus', tasks: ['AI task'], deliverable: 'AI deliverable' }],
  },
  sourceInsights: [
    { sourceId: 's1', insight: 'AI insight from s1' },
    { sourceId: 's999', insight: 'Should be dropped because the id does not exist' },
  ],
  confidence: 'high',
  dataGaps: ['AI gap'],
};

describe('analyzeIdea with a mock AI provider', () => {
  let server: ReturnType<typeof Bun.serve>;
  let baseUrl = '';
  let db: Db;
  const prompts: string[] = [];

  beforeAll(() => {
    db = openDatabase(':memory:');
    server = Bun.serve({
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        if (request.method !== 'POST' || !url.pathname.endsWith('/chat/completions')) {
          return new Response(JSON.stringify({ error: { message: 'not found' } }), { status: 404 });
        }
        const body = (await request.json()) as { model: string; messages: { role: string; content: string }[] };
        prompts.push(body.messages.map((message) => message.content).join('\n'));
        const reply = (content: string) =>
          new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }), {
            headers: { 'content-type': 'application/json' },
          });

        if (body.model === 'error-model')
          return new Response(JSON.stringify({ error: { message: 'mock server exploded' } }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          });
        if (body.model === 'garbage-model') {
          return new Response(
            JSON.stringify({ choices: [{ message: { content: 'Sorry, I cannot help with that.' }, finish_reason: 'stop' }] }),
            { headers: { 'content-type': 'application/json' } },
          );
        }
        if (body.model === 'lowball-model') {
          return reply(
            JSON.stringify({
              ...MOCK_AI_BASE,
              pricing: { ...(MOCK_AI_BASE.pricing as object), recommendedPrice: 5 },
              location: { topAreas: [{ name: 'Nowhere Place', reason: 'x' }], strategyNote: 'Lowball strategy' },
            }),
          );
        }
        return reply(JSON.stringify(MOCK_AI_BASE));
      },
    });
    baseUrl = `http://127.0.0.1:${server.port}/v1`;
  });

  afterAll(() => {
    server.stop(true);
    closeDatabase(db);
  });

  const settings = (model = 'mock-model'): LlmSettings => ({ provider: 'custom', baseUrl, model, apiKey: '' });

  test('merges AI narrative, cost model draft, area picks, and citations into a deterministic report', async () => {
    const report = await analyzeLocal(db, {
      brief: {
        ...BRIEF,
        manualSignals: [{ text: 'Manual note about same-day bike repair in Portland.' }],
      },
      settings: settings(),
    });

    expect(report.ai.status).toBe('ai');
    expect(report.ai.providerId).toBe('custom');
    expect(report.ai.model).toBe('mock-model');
    expect(report.engine).toBe('hybrid');
    expect(report.executiveSummary).toBe(MOCK_AI_BASE.executiveSummary as string);
    expect(report.trend.score).toBe(77);
    expect(report.trend.stage).toBe('Growing');
    expect(report.trend.verdict).toBe('AI: positive momentum from signals and trends.');
    expect(report.trend.drivers[0]!.sourceIds).toEqual(['s1']);
    expect(report.buyers.personas.map((persona) => persona.name)).toEqual(['AI Persona']);
    expect(report.buyers.primaryPersona).toBe('AI Persona');
    expect(report.positioning.valueProposition).toBe('AI value proposition');
    expect(report.positioning.offerIdeas[0]!.name).toBe('AI offer');
    expect(report.pricing.recommendedPrice).toBe(55);
    expect(report.pricing.priceMin).toBe(48);
    expect(report.pricing.priceMax).toBe(65);
    expect(report.pricing.rationale).toBe('AI rationale');
    expect(report.pricing.psychologicalPrice).toBe(54);
    expect(report.pricing.strategy).toBe('AI pricing strategy');

    const result = report.economics.result;
    expect(report.economics.input.costItems.map((item) => item.name)).toEqual(['AI parts', 'AI consumables']);
    expect(result.variableCostPerUnit).toBeCloseTo(16, 6);
    expect(result.directCostPerUnit).toBeCloseTo(16 * 1.03 + 1.5 + 12 + 0.5 + 2, 6);
    expect(result.feesPerUnit).toBeCloseTo(55 * 0.06, 6);
    expect(result.sellingPrice).toBe(55);
    expect(report.economics.input.targetMarginPct).toBe(42);
    expect(report.economics.input.fixedCostsMonthly.rent).toBe(500);
    expect(report.economics.input.fixedCostsMonthly.salaries).toBe(600);
    expect(report.economics.input.unitsPerDay).toEqual({ conservative: 3, base: 8, optimistic: 16 });
    expect(report.economics.input.platformFeePct).toBe(5);
    expect(report.economics.input.otherVariablePct).toBe(1);
    expect(report.economics.draftNotes).toBe('AI note');
    expect(report.economics.draftAssumptions).toEqual(['AI assumption']);

    expect(report.location.rows).toHaveLength(2);
    expect(report.location.aiPicks).toHaveLength(1);
    expect(report.location.aiPicks?.[0]).toMatchObject({
      name: 'Downtown Portland',
      matchedAreaId: 'downtown-portland',
      reason: 'AI Downtown reason',
      suggestedMicroLocations: ['SW 5th Ave'],
      watchouts: ['AI rent warning'],
    });
    expect(report.location.aiStrategyNote).toBe('AI location strategy');
    expect(report.location.channelFit).toBe('AI channel fit');
    expect(report.warnings.some((warning) => warning.includes('Nowhere Place'))).toBe(true);

    expect(report.validation.experiments[0]!.title).toBe('AI experiment');
    expect(report.validation.thirtyDayPlan[0]!.focus).toBe('AI focus');
    expect(report.financialNotes.kpis[0]!.name).toBe('AI KPI');
    expect(report.financialNotes.assumptions).toEqual(['AI financial assumption']);
    expect(report.sourceInsights).toEqual([{ sourceId: 's1', insight: 'AI insight from s1' }]);
    expect(report.confidence).toBe('high');
    expect(report.dataGaps).toEqual(['AI gap']);

    const expectedOverall = Math.round(
      0.4 * 77 + 0.35 * report.location.top[0]!.score + 0.25 * marginScoreFromGrossMargin(result.grossMarginPct),
    );
    expect(report.scores.overall).toBe(expectedOverall);
    assertFiniteDeep(report);

    const prompt = prompts[prompts.length - 1]!;
    expect(prompt).toContain('RESEARCH SIGNALS');
    expect(prompt).toContain('LOCATION SCORES');
    expect(prompt).toContain('BASELINE COST MODEL DRAFT');
    expect(prompt).toContain('REQUIRED JSON SCHEMA');
    expect(prompt).toContain('neighborhood bike repair shop');
    expect(prompt).toContain('Manual note about same-day bike repair');
  });

  test('overrides an AI price below direct cost and drops invalid-only area picks', async () => {
    const report = await analyzeLocal(db, { brief: BRIEF, settings: settings('lowball-model') });
    expect(report.ai.status).toBe('ai');
    expect(report.pricing.recommendedPrice).toBe(50);
    expect(report.economics.result.sellingPrice).toBe(50);
    expect(report.warnings.some((warning) => warning.includes('below direct cost per unit'))).toBe(true);
    expect(report.location.aiPicks).toBeUndefined();
    expect(report.warnings.some((warning) => warning.includes('not recognized'))).toBe(true);
    expect(report.location.aiStrategyNote).toBe('Lowball strategy');
  });

  test('falls back to the local engine with a helpful message when the provider fails', async () => {
    const report = await analyzeLocal(db, { brief: BRIEF, settings: settings('error-model') });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.engine).toBe('local');
    expect(report.ai.error).toContain('500');
    expect(report.ai.providerId).toBe('custom');
    expect(report.executiveSummary.length).toBeGreaterThan(40);
    expect(report.pricing.recommendedPrice).toBe(50);
    expect(report.location.rows).toHaveLength(2);
    expect(report.buyers.personas).toHaveLength(3);
    assertFiniteDeep(report);
  });

  test('falls back when the model returns non-JSON prose', async () => {
    const report = await analyzeLocal(db, { brief: BRIEF, settings: settings('garbage-model') });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.ai.error).toMatch(/JSON/i);
    expect(report.engine).toBe('local');
    assertFiniteDeep(report);
  });

  test('returns a helpful fallback when a required key is missing', async () => {
    const report = await analyzeLocal(db, { brief: BRIEF, settings: { provider: 'openai' } });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.ai.error).toMatch(/No API key/i);
    expect(report.ai.error).toContain('OPENAI_API_KEY');
    assertFiniteDeep(report);
  });
});
