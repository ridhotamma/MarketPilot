import type { AiAnalysis, PlanWeek, ValidationExperiment } from '~/shared/types';
import { formatAmount } from '~/shared/format';
import type { BaselinePricing, LocalContext } from '~/server/modules/analysis/domain/local/types';

export function localValidation(ctx: LocalContext, pricing: BaselinePricing): NonNullable<AiAnalysis['validation']> {
  const top = ctx.location.top[0];
  const areaLabel = top?.raw.displayName ?? top?.name ?? ctx.brief.location;
  const [hook1, hook2] = ctx.template.validationHooks;
  const price = pricing.recommendedPrice;
  const experiments: ValidationExperiment[] = [
    {
      title: 'Offer, quality & price test',
      hypothesis: `Target buyers in ${top?.name ?? ctx.brief.location} see enough value in the offer to pay ${formatAmount(price)}.`,
      method: `${hook1 ?? 'Show or sample the offer to 15–20 target buyers.'} Collect ratings for quality/fit (1–5), perceived value, and willingness to buy at ${formatAmount(price)}.`,
      cost: 50,
      durationDays: 3,
      successCriteria: '≥ 70% rate quality/fit ≥ 4/5 and ≥ 40% say they would buy at the recommended price.',
    },
    {
      title: 'Pre-order or pilot at the leading area',
      hypothesis: `There is enough paid demand around ${areaLabel}.`,
      method: `${hook2 ?? 'Open pre-orders or a small paid pilot for three days.'} Test around ${areaLabel}. Track orders, peak times, and reasons people decline.`,
      cost: 120,
      durationDays: 5,
      successCriteria: `≥ ${Math.max(5, Math.round(ctx.template.demand.conservative))} paid orders and ≥ 5 regular-customer leads.`,
    },
    {
      title: 'Priority channel test',
      hypothesis: 'At least one selected channel produces repeatable orders at a healthy margin.',
      method: `Run a small paid pilot through ${ctx.brief.channels.join(', ')} for 7 days. Track conversion, acquisition cost, and net margin per order after fees.`,
      cost: 80,
      durationDays: 7,
      successCriteria: '≥ 10 paid orders/week, positive contribution margin per order, and at least 3 repeat or referral leads.',
    },
    {
      title: 'Comparable provider audit',
      hypothesis: 'There is a gap in price, quality, or availability to exploit.',
      method: `Review 8–10 comparable providers around ${areaLabel}. Record price, offer, availability, reviews, and common complaints.`,
      cost: 30,
      durationDays: 4,
      successCriteria: 'A list of 3 gaps to test and a final pricing and positioning decision.',
    },
  ];

  const thirtyDayPlan: PlanWeek[] = [
    {
      week: 1,
      focus: 'Validate offer, unit costs, and price',
      tasks: [
        'Finalize the core offer and the exact scope of one unit sold.',
        `Update the cost calculator with quotes from 2–3 suppliers or providers (reference price: ${formatAmount(price)}).`,
        'Run the offer and price test with 15–20 target buyers.',
        'Choose the name, simple visual identity, and initial packaging or handoff.',
      ],
      deliverable: 'Verified unit cost, final price, and 10+ warm leads to contact.',
    },
    {
      week: 2,
      focus: 'First sales (pre-order or pilot)',
      tasks: [
        `Open pre-orders or a small pilot around ${areaLabel}.`,
        'Prepare capacity for 2–3 sales days and set up a simple ordering flow (form, messaging, or checkout).',
        `List the offer on your priority channel (${ctx.brief.channels.join(', ')}).`,
        'Record every transaction: units, channel, time, and feedback.',
      ],
      deliverable: 'First real sales and daily transaction data.',
    },
    {
      week: 3,
      focus: 'Compare actuals with assumptions',
      tasks: [
        'Compare actual costs, wastage, and units sold against the calculator.',
        'Calculate actual break-even and net profit per channel.',
        'Fix the 1–2 most common complaints (quality, speed, packaging, or communication).',
        'Ask the first 10 buyers for honest reviews and testimonials.',
      ],
      deliverable: 'Weekly review report and an improved offer or handoff version.',
    },
    {
      week: 4,
      focus: 'Scale what works, stop what does not',
      tasks: [
        'Focus effort on the 1–2 channels with the best net margin.',
        'Negotiate better pricing with key suppliers or partners.',
        'Launch a simple referral or loyalty offer (stamp card, code, or fifth-order discount).',
        'Decide: continue with fixed hours, add a second location or channel, or adjust the concept.',
      ],
      deliverable: 'A 60-day plan with sales targets and a clear budget.',
    },
  ];
  return { experiments, thirtyDayPlan };
}
