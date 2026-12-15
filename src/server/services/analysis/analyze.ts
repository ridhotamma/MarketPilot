import type { AnalysisReport, IdeaBrief, ProgressEvent } from '~/shared/types';
import { getCategory } from '~/shared/data/categories';
import { calculateLocationScores } from '~/shared/location';
import { formatCurrency } from '~/shared/format';
import { normalizeBrief } from '~/shared/analysis/brief';
import { localHeuristicAnalysis, type LocalContext } from '~/shared/analysis/local';
import { assembleReport } from '~/shared/analysis/report-assembly';
import { createTextFetcher, runResearch } from '~/server/services/research';
import { runAiStep } from './ai-step';
import type { AnalysisRuntime, AnalyzeInput } from './types';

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

  // 3. AI analysis (optional) + local fallback engine
  const ctx: LocalContext = { brief, category, research, location };
  const local = localHeuristicAnalysis(ctx);
  await emit({ stage: 'ai', status: 'active', detail: 'Writing trend, buyer, pricing, and action analysis…' });
  const { aiAnalysis, aiMeta, aiMs } = await runAiStep({
    brief,
    category,
    research,
    location,
    settings: input.settings,
    env,
    fetchImpl,
  });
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
