import type { AiAnalysis, Kpi } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import type { BaselinePricing } from '~/server/modules/analysis/domain/local/types';

export function localFinancialNotes(pricing: BaselinePricing): NonNullable<AiAnalysis['financialNotes']> {
  const draft = pricing.draft;
  const baseResult = pricing.baseResult;
  const breakEvenText =
    baseResult.breakEvenUnitsPerDay !== null
      ? `${Math.ceil(baseResult.breakEvenUnitsPerDay)} units/day`
      : 'Not reachable yet — improve price or costs';
  const kpis: Kpi[] = [
    {
      name: 'Direct cost ratio',
      target: '≤ 35% of selling price',
      why: 'Keeps gross margin healthy and leaves room for operating costs.',
    },
    {
      name: 'Gross margin per unit',
      target: `≥ ${Math.round(baseResult.grossMarginPct)}%`,
      why: 'Covers labor, utilities, packaging, and fixed costs.',
    },
    { name: 'Break-even point (BEP)', target: breakEvenText, why: 'Minimum daily sales needed to cover monthly fixed costs.' },
    {
      name: '30-day repeat orders',
      target: '≥ 30% of customers return',
      why: 'Acquiring a new customer usually costs more than keeping an existing one.',
    },
    {
      name: 'Customer review rating',
      target: '≥ 4.7/5 on your main review or marketplace channel',
      why: 'Influences new buyers and marketplace ranking.',
    },
    {
      name: 'Operating cash buffer',
      target: '≥ 3 months of fixed costs',
      why: 'A cushion if early sales are slower than expected.',
    },
  ];
  const assumptions = [
    ...(draft.assumptions ?? []),
    `Initial monthly fixed costs are ${formatAmount(baseResult.fixedCostsMonthlyTotal)} — adjust for your setup (home-based or tiny setup = 0 rent) and allocation per unit.`,
  ];
  return {
    assumptions: assumptions.slice(0, 8),
    kpis,
    risks: [
      'If daily sales fall below break-even, do not add fixed costs; focus on the channel with the best net margin.',
      'Input and supplier prices change; update the unit economics calculator weekly or whenever costs rise by more than 10%.',
      'This calculation is a planning estimate, not a profit guarantee. Validate with real sales before committing to a lease or large equipment purchase.',
    ],
  };
}
