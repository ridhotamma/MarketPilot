import type { AiAnalysis, PlanWeek, ValidationExperiment } from '~/shared/types';
import { formatCurrency } from '~/shared/format';
import type { BaselinePricing, LocalContext } from '~/server/modules/analysis/domain/local/types';

export function localValidation(ctx: LocalContext, pricing: BaselinePricing): NonNullable<AiAnalysis['validation']> {
  const top = ctx.location.top[0];
  const hotspots = top?.hotspots.slice(0, 2).join(' / ') ?? 'the priority location';
  const [hook1, hook2] = ctx.category.validationHooks;
  const price = pricing.recommendedPrice;
  const experiments: ValidationExperiment[] = [
    {
      title: 'Taste, portion & price test',
      hypothesis: `Target buyers in ${top?.name ?? 'Bandung'} find the taste and portion worth ${formatCurrency(price)}.`,
      method: `${hook1 ?? 'Serve 15–20 samples to target buyers.'} Collect ratings for taste (1–5), portion adequacy, and willingness to buy at ${formatCurrency(price)}.`,
      cost: 350_000,
      durationDays: 3,
      successCriteria: '≥ 70% rate taste ≥ 4/5 and ≥ 40% say they would buy at the recommended price.',
    },
    {
      title: 'Pre-order or pop-up at the priority location',
      hypothesis: `There is enough paid demand around ${top?.hotspots[0] ?? top?.name ?? 'the priority location'}.`,
      method: `${hook2 ?? 'Open pre-orders for 30 portions over three days.'} Test points: ${hotspots}. Track orders, peak hours, and reasons people decline.`,
      cost: 600_000,
      durationDays: 5,
      successCriteria: `≥ ${Math.max(15, Math.round(ctx.category.demand.conservative))} portions sold and ≥ 8 regular-customer leads.`,
    },
    {
      title: 'Delivery channel test',
      hypothesis: 'Delivery orders remain profitable after platform commissions.',
      method:
        'List 3 hero items on 1–2 delivery platforms for 7 days with clear photos and leak-proof packaging. Calculate actual net margin per order.',
      cost: 300_000,
      durationDays: 7,
      successCriteria: '≥ 10 orders/week, rating ≥ 4.7, and positive net profit per portion after commission.',
    },
    {
      title: 'Competitor audit within 1–2 km',
      hypothesis: 'There is a gap in price, taste, or opening hours to exploit.',
      method: `Visit or check 8–10 similar competitors around ${top?.name ?? 'the priority location'} and ${top?.hotspots[1] ?? 'the main road'}. Record price, portion, peak hours, reviews, and common complaints.`,
      cost: 150_000,
      durationDays: 4,
      successCriteria: 'A list of 3 competitor gaps to test and a final pricing and positioning decision.',
    },
  ];

  const topHotspot = top?.hotspots[0] ?? top?.name ?? 'the priority location';
  const thirtyDayPlan: PlanWeek[] = [
    {
      week: 1,
      focus: 'Validate recipe, COGS, and price',
      tasks: [
        'Finalize the recipe and weigh ingredients per portion.',
        `Update the COGS calculator with prices from 2–3 suppliers or markets (reference price: ${formatCurrency(price)}).`,
        'Run the taste and price test with 15–20 target buyers.',
        'Choose the name, a simple logo, and initial packaging.',
      ],
      deliverable: 'Actual COGS per portion, final price, and 10+ warm leads to contact.',
    },
    {
      week: 2,
      focus: 'First sales (pre-order or pop-up)',
      tasks: [
        `Open pre-orders or a pop-up near ${topHotspot}.`,
        'Stock ingredients for 2–3 sales days and set up a simple ordering flow (WhatsApp/form).',
        'List the menu on one delivery platform with clear photos and descriptions.',
        'Record every transaction: portions, channel, hour, and feedback.',
      ],
      deliverable: 'First real sales and daily transaction data.',
    },
    {
      week: 3,
      focus: 'Compare actuals with assumptions',
      tasks: [
        'Compare actual ingredient costs, wastage, and portions sold against the calculator.',
        'Calculate actual break-even and net profit per channel.',
        'Fix the 1–2 most common complaints (taste, portion, speed, packaging).',
        'Ask the first 10 buyers for honest reviews and add them to Google Maps.',
      ],
      deliverable: 'Weekly review report and an improved menu or packaging version.',
    },
    {
      week: 4,
      focus: 'Scale what works, stop what does not',
      tasks: [
        'Focus effort on the 1–2 channels with the best net margin.',
        'Negotiate wholesale pricing with key suppliers or buy together with a local community.',
        'Launch a simple loyalty program (stamp card or fifth-order discount).',
        'Decide: continue with fixed hours, add a second location, or adjust the concept.',
      ],
      deliverable: 'A 60-day plan with sales targets and a clear budget.',
    },
  ];
  return { experiments, thirtyDayPlan };
}
