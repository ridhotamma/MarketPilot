import type { AiAnalysis, AiMeta, IdeaBrief, LocationResult, ResearchBundle } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { buildCogsInput, computeCogs } from '~/shared/cogs';
import { buildAnalysisMessages, generateJson, LlmError, parseAiAnalysis, resolveProvider } from '~/server/services/ai';

export interface AiStepInput {
  brief: IdeaBrief;
  category: CategoryTemplate;
  research: ResearchBundle;
  location: LocationResult;
  settings?: Parameters<typeof resolveProvider>[0];
  env: Record<string, string | undefined>;
  fetchImpl: typeof fetch;
}

export interface AiStepResult {
  aiAnalysis: AiAnalysis | null;
  aiMeta: AiMeta;
  aiMs: number;
}

/** Runs the optional AI step and captures any failure as a local-fallback status. */
export async function runAiStep(input: AiStepInput): Promise<AiStepResult> {
  const { brief, category, research, location, settings, env, fetchImpl } = input;
  const startedAt = Date.now();
  let aiAnalysis: AiAnalysis | null = null;
  let aiMeta: AiMeta;

  try {
    const resolved = resolveProvider(settings, env);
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
      const peek = resolveProvider(settings, env);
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

  return { aiAnalysis, aiMeta, aiMs: Date.now() - startedAt };
}
