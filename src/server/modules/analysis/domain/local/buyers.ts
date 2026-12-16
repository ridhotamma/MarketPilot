import type { AiAnalysis, Persona } from '~/shared/types';
import { BANDUNG_CITY } from '~/shared/data/bandung';
import { formatCurrency, formatNumber } from '~/shared/format';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';

export function localBuyers(ctx: LocalContext, recommendedPrice: number): NonNullable<AiAnalysis['buyers']> {
  const personas: Persona[] = ctx.category.personas.map((item) => ({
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
  const baseUnits = ctx.category.demand.base;
  const monthlyRevenue = baseUnits * 26 * recommendedPrice;
  const sizingNote = `Bandung City has ${formatNumber(BANDUNG_CITY.population2024)} residents (BPS 2024). For ${ctx.location.focusLabel.toLowerCase()}, priority districts are ${topThree}. Core segments are derived from ${ctx.category.shortLabel.toLowerCase()} buyer patterns and each district's profile. Illustrative starting scale: ${baseUnits} portions/day × 26 days × ${formatCurrency(recommendedPrice)} ≈ ${formatCurrency(monthlyRevenue, { compact: true })}/month — a sales target to test, not a market size.`;
  return {
    personas: personas.slice(0, 3),
    primaryPersona: personas[0]?.name ?? 'Local daily buyer',
    sizingNote,
  };
}
