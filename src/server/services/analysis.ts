import type {
  AiAnalysis,
  AiMeta,
  AnalysisReport,
  IdeaBrief,
  LlmSettings,
  ProgressEvent,
} from '~/shared/types';
import { getCategory } from '~/shared/data/categories';
import { buildCogsInput, computeCogs } from '~/shared/cogs';
import { calculateLocationScores } from '~/shared/location';
import { formatCurrency } from '~/shared/format';
import { normalizeBrief } from '~/shared/analysis/brief';
import { localHeuristicAnalysis, type LocalContext } from '~/shared/analysis/local';
import { assembleReport } from '~/shared/analysis/assemble';
import type { Db } from '~/server/db';
import { createTextFetcher } from '~/server/services/research/http-client';
import { runResearch } from '~/server/services/research/signals';
import { buildAnalysisMessages } from '~/server/services/llm/prompts';
import { generateJson, LlmError, resolveProvider } from '~/server/services/llm/client';
import { parseAiAnalysis } from '~/server/services/llm/parse';

export interface AnalysisRuntime {
  db: Db;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  offline?: boolean;
}

export interface AnalyzeInput {
  brief: unknown;
  settings?: LlmSettings | null;
  refresh?: boolean;
  offline?: boolean;
  onProgress?: (event: ProgressEvent) => void | Promise<void>;
}

/**
 * Orchestrates one analysis: research → location scoring → AI (optional) →
 * deterministic COGS/pricing → merged report. Never throws because of AI failure;
 * failures are captured in report.ai and the local engine completes the report.
 */
export async function analyzeIdea(runtime: AnalysisRuntime, input: AnalyzeInput): Promise<AnalysisReport> {
  const startedAt = Date.now();
  const brief: IdeaBrief = normalizeBrief(input.brief);
  const category = getCategory(brief.categoryId);
  const offline = input.offline ?? runtime.offline ?? false;
  const refresh = Boolean(input.refresh);
  const env = runtime.env ?? process.env;
  const fetchImpl = runtime.fetchImpl ?? fetch;

  const emit = async (event: ProgressEvent) => {
    try {
      await input.onProgress?.(event);
    } catch {
      // progress callback failures must never break the analysis
    }
  };

  // 1. Research signals
  await emit({ stage: 'signals', status: 'active', detail: 'Collecting news, trend, and source signals…' });
  const researchStarted = Date.now();
  const fetcher = createTextFetcher(runtime.db, { offline });
  const research = await runResearch(brief, category, { db: runtime.db, fetcher }, { refresh, offline });
  const researchMs = Date.now() - researchStarted;
  await emit({
    stage: 'signals',
    status: 'done',
    detail:
      research.signals.length > 0
        ? `${research.signals.length} signals from ${research.momentum.sourceCount} sources`
        : 'No matching news signals — using district data and category benchmarks',
  });

  // 2. Location scoring
  await emit({ stage: 'location', status: 'active', detail: 'Scoring 30 Bandung City districts…' });
  const location = calculateLocationScores(brief, { osmCounts: research.osmCounts });
  await emit({
    stage: 'location',
    status: 'done',
    detail: `${location.top[0]?.name ?? '-'} leads with a score of ${location.top[0]?.score ?? 0}`,
  });

  // 3. AI analysis (optional)
  const ctx: LocalContext = { brief, category, research, location };
  const local = localHeuristicAnalysis(ctx);
  let aiAnalysis: AiAnalysis | null = null;
  let aiMeta: AiMeta;
  let aiMs = 0;

  await emit({ stage: 'ai', status: 'active', detail: 'Writing trend, buyer, pricing, and action analysis…' });
  const aiStarted = Date.now();
  try {
    const resolved = resolveProvider(input.settings, env);
    if (!resolved) {
      aiMeta = {
        status: 'local',
        note: 'Auto mode: no API key found in the server environment. This report uses the built-in local engine (no external AI).',
      };
    } else {
      const baseInput = buildCogsInput(category.cogsDraft, {
        sellingPrice: brief.targetPrice ?? category.suggestedPrice,
        fallbackUnits: category.demand,
        operatingDaysPerMonth: 26,
      });
      const baseResult = computeCogs(baseInput);
      const messages = buildAnalysisMessages({
        brief,
        category,
        research,
        location,
        baseCogs: baseInput,
        baseIngredientCost: baseResult.ingredientCostPerPortion,
      });
      const generated = await generateJson(
        resolved,
        messages,
        { temperature: 0.35, maxTokens: 6000, timeoutMs: 120_000 },
        fetchImpl,
      );
      aiAnalysis = parseAiAnalysis(generated.text);
      aiMeta = {
        status: 'ai',
        providerId: resolved.preset.id,
        providerName: resolved.preset.name,
        model: resolved.model,
        latencyMs: generated.latencyMs,
      };
    }
  } catch (error) {
    const llmError = error instanceof LlmError ? error : null;
    let providerId: string | undefined;
    let providerName: string | undefined;
    let model: string | undefined;
    try {
      const peek = resolveProvider(input.settings, env);
      if (peek) {
        providerId = peek.preset.id;
        providerName = peek.preset.name;
        model = peek.model;
      }
    } catch {
      // provider could not be resolved (missing key / config); keep fields empty
    }
    aiMeta = {
      status: 'local-fallback',
      ...(providerId ? { providerId } : {}),
      ...(providerName ? { providerName } : {}),
      ...(model ? { model } : {}),
      error: llmError?.message ?? (error instanceof Error ? error.message : 'Unknown error while calling the AI provider.'),
      note: 'The report was still generated with the local analysis engine. Fix AI settings and run again for AI analysis.',
    };
    aiAnalysis = null;
  }
  aiMs = Date.now() - aiStarted;
  await emit({
    stage: 'ai',
    status: 'done',
    detail:
      aiMeta.status === 'ai'
        ? `${aiMeta.providerName} · ${aiMeta.model} (${(aiMs / 1000).toFixed(1)}s)`
        : aiMeta.status === 'local'
          ? 'Local analysis engine (no API key)'
          : 'Fell back to the local engine — AI unavailable',
  });

  // 4. Deterministic COGS, pricing, merge
  await emit({ stage: 'calc', status: 'active', detail: 'Calculating COGS, price, margin, break-even, and profit scenarios…' });
  const report = assembleReport({
    brief,
    category,
    research,
    location,
    aiAnalysis,
    aiMeta,
    local,
    timings: { startedAt, researchMs, aiMs },
  });
  await emit({
    stage: 'calc',
    status: 'done',
    detail: `Direct COGS ${formatCurrency(report.cogs.result.directCostPerPortion)}/portion · price ${formatCurrency(report.pricing.recommendedPrice)}`,
  });

  await emit({ stage: 'finalize', status: 'active' });
  await emit({ stage: 'finalize', status: 'done', detail: 'Report ready' });
  return report;
}
