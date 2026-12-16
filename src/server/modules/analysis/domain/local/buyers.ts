import type { AiAnalysis, Persona } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';

export function localBuyers(ctx: LocalContext, recommendedPrice: number): NonNullable<AiAnalysis['buyers']> {
  const personas: Persona[] = ctx.template.personas.map((item) => ({
    ...item,
    needs: [...item.needs],
    buyingTriggers: [...item.buyingTriggers],
    whereToFind: [...item.whereToFind],
  }));
  const totalShares = personas.reduce((sum, item) => sum + (item.estimatedSharePct ?? 0), 0);
  if (totalShares <= 0) {
    const equal = Math.floor(100 / Math.max(1, personas.length));
    personas.forEach((item) => (item.estimatedSharePct = equal));
  }
  const topThree = ctx.location.top
    .slice(0, 3)
    .map((row) => row.name)
    .join(', ');
  const baseUnits = ctx.template.demand.base;
  const monthlyRevenue = baseUnits * 26 * recommendedPrice;
  const sizingNote = `For a ${ctx.location.focusLabel.toLowerCase()} focus in ${ctx.brief.location}, the leading candidate areas are ${topThree || ctx.brief.location}. Core segments come from the ${ctx.template.label.toLowerCase()} template and should be validated directly with real buyers. Illustrative starting volume: ${baseUnits} units/day × 26 days × ${formatAmount(recommendedPrice)} ≈ ${formatAmount(monthlyRevenue, { compact: true })}/month — a sales target to test, not a market-size estimate.`;
  return {
    personas: personas.slice(0, 3),
    primaryPersona: personas[0]?.name ?? 'Core buyer',
    sizingNote,
  };
}
