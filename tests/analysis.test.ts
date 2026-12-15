import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { analyzeIdea } from '~/server/services/analysis';
import { openDatabase, type Db } from '~/server/db';
import { InputError, matchDistrictName, normalizeBrief } from '~/shared/analysis/brief';
import { marginScoreFromGrossMargin } from '~/shared/cogs';
import type { LlmSettings } from '~/shared/types';

const BRIEF = {
  idea: 'Sell smashed fried chicken with sambal matah and jumbo portions',
  categoryId: 'fried-chicken',
  city: 'Bandung City',
  budget: 15_000_000,
  channels: ['dine-in', 'takeaway', 'delivery'],
};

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
  test('sanitizes fields and auto-detects the category', () => {
    const brief = normalizeBrief({
      idea: '  Sell   creamy seblak with mozzarella  ',
      categoryId: 'auto',
      city: 'Bandung',
      budget: '8000000',
      targetPrice: 'IDR 18,000',
      channels: ['takeaway', 'delivery', 'unknown-channel'],
      notes: '  Important note  ',
      manualSignals: [{ text: 'Review: tasty', url: 'javascript:alert(1)' }, { url: 'https://example.com/review' }],
    });
    expect(brief.idea).toBe('Sell creamy seblak with mozzarella');
    expect(brief.categoryId).toBe('spicy-snacks');
    expect(brief.city).toBe('Bandung City');
    expect(brief.budget).toBe(8_000_000);
    expect(brief.targetPrice).toBe(18_000);
    expect(brief.channels).toEqual(['takeaway', 'delivery']);
    expect(brief.notes).toBe('Important note');
    expect(brief.manualSignals).toHaveLength(2);
    expect(brief.manualSignals?.[0]?.url).toBeUndefined();
    expect(brief.manualSignals?.[1]?.url).toBe('https://example.com/review');
  });

  test('applies defaults for empty channels and rejects invalid input', () => {
    const brief = normalizeBrief({ idea: 'Sell palm sugar milk coffee', budget: -50, channels: [] });
    expect(brief.channels).toEqual(['takeaway', 'delivery', 'dine-in']);
    expect(brief.budget).toBe(0);
    expect(() => normalizeBrief({ idea: ' ' })).toThrow(InputError);
    expect(() => normalizeBrief({ idea: 'Sell meatballs', city: 'Surabaya' })).toThrow(/Bandung City/);
    expect(() => normalizeBrief(null)).toThrow(InputError);
    expect(normalizeBrief({ idea: 'Sell chicken meatball soup' }).categoryId).toBe('meatball-soup');
  });
});

describe('district name matching', () => {
  test('matches common AI spellings and rejects unknown places', () => {
    expect(matchDistrictName('Coblong')?.id).toBe('coblong');
    expect(matchDistrictName('Kecamatan Coblong, Bandung')?.id).toBe('coblong');
    expect(matchDistrictName('Ujung Berung')?.id).toBe('ujungberung');
    expect(matchDistrictName('Astana Anyar')?.id).toBe('astana-anyar');
    expect(matchDistrictName('Kec. Cicendo')?.id).toBe('cicendo');
    expect(matchDistrictName('Kecamatan Fiktif')).toBeUndefined();
    expect(matchDistrictName('Dago')).toBeUndefined();
  });
});

describe('analyzeIdea in local mode (offline research)', () => {
  let db: Db;
  beforeAll(() => {
    db = openDatabase(':memory:');
  });
  afterAll(() => db.close());

  test('produces a complete internally consistent report without an API key', async () => {
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: BRIEF, settings: null });

    expect(report.engine).toBe('local');
    expect(report.ai.status).toBe('local');
    expect(report.brief.categoryId).toBe('fried-chicken');
    expect(report.research.signals).toHaveLength(0);
    expect(report.research.poiStatus).toBe('fallback');
    expect(report.sourcesUsed.length).toBeGreaterThanOrEqual(25);
    expect(report.sourcesUsed.find((source) => source.id === 'bps-bandung')?.status).toBe('ok');

    // Scores
    expect(report.scores.overall).toBeGreaterThan(0);
    expect(report.scores.overall).toBeLessThanOrEqual(100);
    expect(report.scores.trend).toBe(report.trend.score);
    expect(report.scores.location).toBe(report.location.top[0]!.score);
    const expectedOverall = Math.round(
      0.4 * report.scores.trend +
        0.35 * report.scores.location +
        0.25 * marginScoreFromGrossMargin(report.cogs.result.grossMarginPct),
    );
    expect(report.scores.overall).toBe(expectedOverall);
    expect(report.scores.label.length).toBeGreaterThan(3);

    // Locations
    expect(report.location.rows).toHaveLength(30);
    expect(report.location.top).toHaveLength(3);
    expect(report.location.top.every((row) => row.tier === 'Top priority')).toBe(true);
    expect(report.location.aiPicks).toBeUndefined();
    expect(report.location.aiStrategyNote?.length).toBeGreaterThan(30);

    // Pricing and COGS consistency
    const result = report.cogs.result;
    expect(report.pricing.recommendedPrice).toBe(result.sellingPrice);
    expect(report.cogs.input.sellingPrice).toBe(result.sellingPrice);
    expect(result.sellingPrice).toBeGreaterThanOrEqual(18_000);
    expect(result.sellingPrice).toBeLessThanOrEqual(24_000);
    expect(result.directCostPerPortion).toBeGreaterThan(0);
    expect(result.grossProfitPerPortion).toBeCloseTo(result.sellingPrice - result.directCostPerPortion, 6);
    expect(result.netProfitPerPortion).toBeCloseTo(result.sellingPrice - result.directCostPerPortion - result.feesPerPortion, 6);
    expect(result.fixedCostsMonthlyTotal).toBe(4_600_000);
    const base = result.scenarios.find((scenario) => scenario.key === 'base')!;
    expect(base.unitsPerDay).toBe(30);
    expect(base.unitsPerMonth).toBe(780);
    expect(base.profitMonthly).toBeCloseTo(base.revenueMonthly - base.cogsMonthly - base.feesMonthly - base.fixedMonthly, 6);
    expect(result.ingredientBreakdown.some((item) => item.costPerPortion <= 0)).toBe(false);
    expect(report.cogs.draftAssumptions.length).toBeGreaterThan(0);

    // Narrative sections
    expect(report.executiveSummary).toContain('fried chicken');
    expect(report.executiveSummary).toContain(String(report.scores.overall));
    expect(report.trend.drivers.length).toBeGreaterThanOrEqual(2);
    expect(report.trend.risks.length).toBeGreaterThanOrEqual(2);
    expect(report.buyers.personas).toHaveLength(3);
    expect(report.buyers.sizingNote).toContain('2,528,163');
    expect(report.buyers.marketContext.cityPopulation).toBe(2_528_163);
    expect(report.positioning.menuIdeas.length).toBeGreaterThanOrEqual(3);
    expect(report.positioning.salesChannels.find((channel) => channel.channel === 'Delivery')?.fit).toBe('high');
    expect(report.pricing.rationale).toContain('COGS');
    expect(report.pricing.competitorBandNote).toContain('Market price ranges');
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
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: { ...BRIEF, targetPrice: 19_000 } });
    expect(report.pricing.recommendedPrice).toBe(19_000);
    expect(report.cogs.result.sellingPrice).toBe(19_000);
    expect(report.cogs.result.grossMarginPct).toBeLessThan(35);

    const tooCheap = await analyzeIdea({ db, env: {}, offline: true }, { brief: { ...BRIEF, targetPrice: 5_000 } });
    expect(tooCheap.pricing.recommendedPrice).toBe(5_000);
    expect(tooCheap.cogs.result.isValid).toBe(true);
    expect(tooCheap.warnings.some((warning) => warning.includes('below direct COGS'))).toBe(true);
    expect(tooCheap.scores.overall).toBeLessThan(report.scores.overall);
  });

  test('manual signals flow into research, source insights, and trend drivers', async () => {
    const report = await analyzeIdea(
      { db, env: {}, offline: true },
      {
        brief: {
          ...BRIEF,
          manualSignals: [{ text: 'Google Maps review: the sambal matah is great, expect a 15 minute queue at lunch.' }],
        },
      },
    );
    expect(report.research.signals).toHaveLength(1);
    expect(report.research.signals[0]!.id).toBe('s1');
    expect(report.sourceInsights[0]!.sourceId).toBe('s1');
    expect(report.trend.drivers.some((driver) => driver.sourceIds.includes('s1'))).toBe(true);
    expect(report.sourcesUsed.find((source) => source.id === 'manual')?.count).toBe(1);
  });

  test('progress events fire in order for SSE clients', async () => {
    const events: string[] = [];
    await analyzeIdea(
      { db, env: {}, offline: true },
      {
        brief: BRIEF,
        onProgress: (event) => {
          events.push(`${event.stage}:${event.status}`);
        },
      },
    );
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
    'AI TEST SUMMARY: a strong opportunity for smashed fried chicken in Bandung with sambal matah as the differentiator.',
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
        segment: 'Office workers',
        ageRange: '24–35',
        description: 'AI persona description.',
        needs: ['Filling', 'Spicy'],
        buyingTriggers: ['Lunch break'],
        priceSensitivity: 'medium',
        whereToFind: ['Office hubs'],
        estimatedSharePct: 60,
      },
    ],
    primaryPersona: 'AI Persona',
    sizingNote: 'Market size note from AI.',
  },
  positioning: {
    valueProposition: 'AI value proposition',
    differentiators: ['AI differentiator'],
    menuIdeas: [{ name: 'AI menu', description: 'AI menu description', price: 25_000, role: 'Signature' }],
    brandingIdeas: ['AI brand idea'],
    salesChannels: [{ channel: 'Delivery', fit: 'high', notes: 'AI channel note' }],
  },
  pricing: {
    strategy: 'AI pricing strategy',
    recommendedPrice: 23_000,
    priceMin: 19_000,
    priceMax: 26_000,
    rationale: 'AI rationale',
    psychologicalPrice: 22_900,
    bundleIdeas: ['AI bundle'],
    competitorBandNote: 'AI band note',
  },
  cogsDraft: {
    ingredients: [
      { name: 'AI chicken', qtyPerPortion: 100, unit: 'gram', packPrice: 40_000, packSize: 1, packUnit: 'kg' },
      { name: 'AI sambal', qtyPerPortion: 30, unit: 'gram', packPrice: 20_000, packSize: 1, packUnit: 'kg' },
    ],
    packagingCostPerPortion: 1200,
    laborCostPerPortion: 1000,
    utilityCostPerPortion: 600,
    overheadCostPerPortion: 400,
    wastagePct: 3,
    platformFeePct: 8,
    otherVariablePct: 1,
    targetMarginPct: 38,
    fixedCostsMonthly: { rent: 1_000_000 },
    unitsPerDay: { conservative: 12, base: 28, optimistic: 45 },
    notes: 'AI note',
    assumptions: ['AI assumption'],
  },
  location: {
    topDistricts: [
      {
        name: 'Kecamatan Coblong, Bandung',
        reason: 'AI Coblong reason',
        suggestedMicroLocations: ['Jl. Dago AI'],
        watchouts: ['AI rent warning'],
      },
      { name: 'Kecamatan Fiktif', reason: 'Invalid place' },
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
        cost: 200_000,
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
            {
              headers: { 'content-type': 'application/json' },
            },
          );
        }
        if (body.model === 'lowball-model') {
          return reply(
            JSON.stringify({
              ...MOCK_AI_BASE,
              pricing: { ...(MOCK_AI_BASE.pricing as object), recommendedPrice: 5_000 },
              location: { topDistricts: [{ name: 'Nowhere Place', reason: 'x' }], strategyNote: 'Lowball strategy' },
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
    db.close();
  });

  const settings = (model = 'mock-model'): LlmSettings => ({ provider: 'custom', baseUrl, model, apiKey: '' });

  test('merges AI narrative, COGS draft, location picks, and citations into a deterministic report', async () => {
    const report = await analyzeIdea(
      { db, env: {}, offline: true },
      {
        brief: { ...BRIEF, manualSignals: [{ text: 'Manual note about smashed fried chicken with sambal matah.' }] },
        settings: settings(),
      },
    );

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
    expect(report.positioning.menuIdeas[0]!.name).toBe('AI menu');
    expect(report.pricing.recommendedPrice).toBe(23_000);
    expect(report.pricing.priceMin).toBe(19_000);
    expect(report.pricing.priceMax).toBe(26_000);
    expect(report.pricing.rationale).toBe('AI rationale');
    expect(report.pricing.psychologicalPrice).toBe(22_900);
    expect(report.pricing.strategy).toBe('AI pricing strategy');

    const result = report.cogs.result;
    expect(report.cogs.input.ingredients.map((item) => item.name)).toEqual(['AI chicken', 'AI sambal']);
    expect(result.ingredientCostPerPortion).toBeCloseTo(4600, 6);
    expect(result.directCostPerPortion).toBeCloseTo(4600 * 1.03 + 1200 + 1000 + 600 + 400, 6);
    expect(result.feesPerPortion).toBeCloseTo(23_000 * 0.09, 6);
    expect(result.sellingPrice).toBe(23_000);
    expect(report.cogs.input.targetMarginPct).toBe(38);
    expect(report.cogs.input.fixedCostsMonthly.rent).toBe(1_000_000);
    expect(report.cogs.input.fixedCostsMonthly.salaries).toBe(1_500_000);
    expect(report.cogs.input.unitsPerDay).toEqual({ conservative: 12, base: 28, optimistic: 45 });
    expect(report.cogs.input.platformFeePct).toBe(8);
    expect(report.cogs.input.otherVariablePct).toBe(1);
    expect(report.cogs.draftNotes).toBe('AI note');
    expect(report.cogs.draftAssumptions).toEqual(['AI assumption']);

    expect(report.location.rows).toHaveLength(30);
    expect(report.location.aiPicks).toHaveLength(1);
    expect(report.location.aiPicks?.[0]).toMatchObject({
      name: 'Coblong',
      matchedDistrictId: 'coblong',
      reason: 'AI Coblong reason',
      suggestedMicroLocations: ['Jl. Dago AI'],
      watchouts: ['AI rent warning'],
    });
    expect(report.location.aiStrategyNote).toBe('AI location strategy');
    expect(report.location.channelFit).toBe('AI channel fit');
    expect(report.warnings.some((warning) => warning.includes('Kecamatan Fiktif'))).toBe(true);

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
    expect(prompt).toContain('BASELINE COGS DRAFT');
    expect(prompt).toContain('REQUIRED JSON SCHEMA');
    expect(prompt).toContain('smashed fried chicken');
    expect(prompt).toContain('Manual note about smashed fried chicken');
  });

  test('overrides an AI price below COGS and drops invalid-only location picks', async () => {
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: BRIEF, settings: settings('lowball-model') });
    expect(report.ai.status).toBe('ai');
    expect(report.pricing.recommendedPrice).toBe(24_000);
    expect(report.cogs.result.sellingPrice).toBe(24_000);
    expect(report.warnings.some((warning) => warning.includes('below direct COGS'))).toBe(true);
    expect(report.location.aiPicks).toBeUndefined();
    expect(report.warnings.some((warning) => warning.includes('not recognized'))).toBe(true);
    expect(report.location.aiStrategyNote).toBe('Lowball strategy');
  });

  test('falls back to the local engine with a helpful message when the provider fails', async () => {
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: BRIEF, settings: settings('error-model') });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.engine).toBe('local');
    expect(report.ai.error).toContain('500');
    expect(report.ai.providerId).toBe('custom');
    expect(report.executiveSummary.length).toBeGreaterThan(40);
    expect(report.pricing.recommendedPrice).toBe(24_000);
    expect(report.location.rows).toHaveLength(30);
    expect(report.buyers.personas).toHaveLength(3);
    assertFiniteDeep(report);
  });

  test('falls back when the model returns non-JSON prose', async () => {
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: BRIEF, settings: settings('garbage-model') });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.ai.error).toMatch(/JSON/i);
    expect(report.engine).toBe('local');
    assertFiniteDeep(report);
  });

  test('returns a helpful fallback when a required key is missing', async () => {
    const report = await analyzeIdea({ db, env: {}, offline: true }, { brief: BRIEF, settings: { provider: 'openai' } });
    expect(report.ai.status).toBe('local-fallback');
    expect(report.ai.error).toMatch(/No API key/i);
    expect(report.ai.error).toContain('OPENAI_API_KEY');
    assertFiniteDeep(report);
  });
});
