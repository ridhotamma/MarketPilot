import type {
  AiAnalysis,
  CogsDraft,
  CogsResult,
  IdeaBrief,
  Kpi,
  LocationResult,
  Persona,
  PlanWeek,
  ResearchBundle,
  ResearchSignal,
  RiskItem,
  SalesChannelFit,
  TrendDriver,
  ValidationExperiment,
} from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { BANDUNG_CITY } from '~/shared/data/bandung';
import { buildCogsInput, computeCogs } from '~/shared/cogs';
import { clamp, formatCurrency, formatDate, formatNumber, formatPercent, roundToNicePrice } from '~/shared/format';

export interface LocalContext {
  brief: IdeaBrief;
  category: CategoryTemplate;
  research: ResearchBundle;
  location: LocationResult;
}

export interface BaselinePricing {
  draft: CogsDraft;
  baseResult: CogsResult;
  recommendedPrice: number;
  marketPrice: number;
  priceMin: number;
  priceMax: number;
  targetMarginPct: number;
}

/** Deterministic, market-anchored price on top of the category template. */
export function computeBaselinePricing(ctx: LocalContext): BaselinePricing {
  const { category, brief } = ctx;
  const draft = structuredClone(category.cogsDraft);
  const targetMarginPct = draft.targetMarginPct ?? category.targetMarginPct;
  const initialPrice = brief.targetPrice && brief.targetPrice > 0 ? brief.targetPrice : category.suggestedPrice;
  const baseInput = buildCogsInput(draft, {
    sellingPrice: initialPrice,
    operatingDaysPerMonth: 26,
    fallbackUnits: category.demand,
    fallbackTargetMarginPct: category.targetMarginPct,
  });
  const baseResult = computeCogs(baseInput);
  const band = category.priceBand.standard;
  const marketPrice = roundToNicePrice(clamp(baseResult.recommendedPriceRounded, band[0], band[1]));
  const recommendedPrice = brief.targetPrice && brief.targetPrice > 0 ? Math.round(brief.targetPrice) : marketPrice;
  return {
    draft,
    baseResult,
    recommendedPrice,
    marketPrice,
    priceMin: roundToNicePrice(band[0]),
    priceMax: roundToNicePrice(band[1]),
    targetMarginPct,
  };
}

function detectSignalTone(signals: ResearchSignal[]): { positive: number; negative: number; negativeTitles: string[] } {
  const positiveWords = [
    'viral', 'naik', 'tren', 'permintaan', 'peluang', 'bertumbuh', 'ekspansi', 'ramai', 'favorit', 'digemari',
    'laris', 'meningkat', 'investasi', 'growth', 'demand', 'popular', 'booming', 'surge',
  ];
  const negativeWords = [
    'sepi', 'tutup', 'bangkrut', 'rugi', 'penurunan', 'menurun', 'jenuh', 'gagal', 'phk', 'anjlok', 'merosot',
    'gulung tikar', 'decline', 'closure', 'slump', 'layoff',
  ];
  let positive = 0;
  let negative = 0;
  const negativeTitles: string[] = [];
  for (const signal of signals) {
    const text = `${signal.title} ${signal.snippet ?? ''}`.toLowerCase();
    if (positiveWords.some((word) => text.includes(word))) positive++;
    if (negativeWords.some((word) => text.includes(word))) {
      negative++;
      if (negativeTitles.length < 2) negativeTitles.push(signal.title);
    }
  }
  return { positive, negative, negativeTitles };
}

export function localTrend(ctx: LocalContext): NonNullable<AiAnalysis['trend']> {
  const { category, research, location, brief } = ctx;
  const { positive, negative, negativeTitles } = detectSignalTone(research.signals);
  const momentum = research.momentum;
  const signalCount = research.signals.length;

  let score: number;
  if (signalCount === 0) {
    score = 48 + Math.min(8, Math.round(momentum.matchedTrendCount * 3));
  } else {
    score = 34 + momentum.score * 0.36 + Math.min(9, momentum.matchedTrendCount * 3);
    score += Math.min(8, positive * 2);
    score -= Math.min(14, negative * 3.5);
  }
  score = clamp(Math.round(score), 15, 90);

  const stage =
    negative >= 3 && score < 50
      ? 'Declining'
      : positive >= 2 && score >= 58
        ? 'Growing'
        : score >= 66
          ? 'Growing'
          : signalCount === 0
            ? 'Mature'
            : 'Mature';

  const verdict =
    signalCount === 0
      ? `No matching news signals were found for this idea; the trend score of ${score}/100 is tentative and category-based. Validate local demand before producing at scale.`
      : negative > positive && negative >= 2
        ? `Mixed market signals with negative pressure (${negative} signals). Trend score ${score}/100 — focus on differentiation and cost validation before expanding.`
        : score >= 68
          ? `Positive momentum: ${signalCount} relevant signals, ${momentum.recent30dCount} published in the last 30 days. Trend score ${score}/100.`
          : `Moderate momentum: ${signalCount} relevant signals from ${momentum.sourceCount} sources, but no major spike yet. Trend score ${score}/100.`;

  const drivers: TrendDriver[] = [];
  for (const signal of research.signals.slice(0, 3)) {
    drivers.push({
      title: signal.title.length > 110 ? `${signal.title.slice(0, 109)}…` : signal.title,
      detail: `${signal.sourceName}${signal.publishedAt ? ` · ${formatDate(signal.publishedAt)}` : ''}: ${(signal.snippet ?? 'Open the source for details.').slice(0, 220)}`,
      sourceIds: [signal.id],
    });
  }
  const top = location.top[0];
  if (top) {
    drivers.push({
      title: `Buyer concentration in ${top.name}`,
      detail: `${top.character}. Population ${formatNumber(top.population2024)} (growing ${formatPercent(top.growthPct, 2)}/year); location score ${top.score}/100 for ${location.focusLabel.toLowerCase()} focus.`,
      sourceIds: [],
    });
  }
  if (research.topKeywords.length > 0) {
    drivers.push({
      title: 'Keywords appearing most often in signals',
      detail: `Prominent topics: ${research.topKeywords.slice(0, 6).map((k) => k.word).join(', ')}. Use them as messaging input, not as demand figures.`,
      sourceIds: [],
    });
  } else {
    drivers.push({
      title: `Category character: ${category.shortLabel.toLowerCase()}`,
      detail: category.description,
      sourceIds: [],
    });
  }

  const avgCompetition = top ? top.components.competition : 50;
  const risks: RiskItem[] = [
    {
      title: 'Competition at the priority location',
      severity: avgCompetition < 35 ? 'high' : avgCompetition < 55 ? 'medium' : 'low',
      detail: `${top?.name ?? 'The top location'} scores ${Math.round(avgCompetition)}/100 for competitive room (culinary density index ${top?.raw.foodDensity ?? '-'}/100). Lower scores mean denser competition.`,
      mitigation: 'Choose a clearly visible differentiator (taste, portion, packaging, or opening hours), then benchmark prices against 5–10 competitors within 1–2 km.',
    },
    {
      title: 'Ingredient price volatility',
      severity: 'medium',
      detail: 'Chicken, eggs, cooking oil, milk, and fresh produce move seasonally and can erode margin unless prices are adjusted.',
      mitigation: 'Compare 2–3 suppliers or markets, record weekly prices, and keep a 5–10% buffer in ingredient costs.',
    },
    {
      title: 'Fixed costs and rent burden',
      severity: brief.budget < 15_000_000 ? 'high' : 'medium',
      detail: `Starting budget ${formatCurrency(brief.budget, { compact: true })} against estimated fixed costs of ${formatCurrency(totalFixedFromDraft(category), { compact: true })}/month. Rent is the biggest risk if early sales miss target.`,
      mitigation: 'Start from home, pop-ups, or pre-orders, or share space under a revenue-share deal. Do not sign a long lease before proving break-even.',
    },
  ];
  if (brief.channels.includes('delivery')) {
    risks.push({
      title: 'Delivery platform commissions',
      severity: 'medium',
      detail: 'Marketplace commissions of 15–25% can cut margin. The calculator uses a blended estimate; check actual commission tiers in the merchant dashboard.',
      mitigation: 'Set a delivery-specific price or minimum order, push direct orders through WhatsApp/Instagram, and review net margin per channel weekly.',
    });
  }
  if (negativeTitles.length > 0) {
    risks.push({
      title: 'Negative news signals',
      severity: negative >= 3 ? 'high' : 'medium',
      detail: `Found ${negative} negative-toned signals, e.g. "${negativeTitles[0]!.slice(0, 90)}". This may indicate saturation or cost pressure in the segment.`,
      mitigation: 'Read the original source, check whether the trend is local or national, and consider a more cost-efficient positioning.',
    });
  }

  const bundleIdea = category.menuIdeas.find((item) => /bundl|paket|combo|platter|pack/i.test(`${item.role ?? ''} ${item.name}`));
  const opportunities: string[] = [
    ...category.differentiators.slice(0, 3).map((item) => `Differentiator: ${item}`),
    bundleIdea ? `Bundle idea: ${bundleIdea.name} to lift average order value.` : 'Bundle a main item with a drink to lift average order value.',
  ];

  return { score, verdict, stage, drivers: drivers.slice(0, 5), risks: risks.slice(0, 5), opportunities: opportunities.slice(0, 5) };
}

function totalFixedFromDraft(category: CategoryTemplate): number {
  const fixed = category.cogsDraft.fixedCostsMonthly ?? {};
  return (fixed.rent ?? 0) + (fixed.salaries ?? 0) + (fixed.utilities ?? 0) + (fixed.equipmentDepreciation ?? 0) + (fixed.marketing ?? 0) + (fixed.other ?? 0);
}

export function fallbackSalesChannels(brief: IdeaBrief): SalesChannelFit[] {
  const labels: Record<IdeaBrief['channels'][number], string> = {
    'dine-in': 'Dine-in',
    takeaway: 'Takeaway',
    delivery: 'Delivery',
    catering: 'Catering',
  };
  const notes: Record<IdeaBrief['channels'][number], string> = {
    'dine-in': 'Rely on a high-traffic location, a clean atmosphere, and consistent opening hours.',
    takeaway: 'Heat-safe, leak-proof packaging and consistent portions are key to repeat orders.',
    delivery: 'Optimize menu photos, clear descriptions, leak-proof packaging, and platform opening hours.',
    catering: 'Create a minimum-order package (e.g. 20 portions), H-1 ordering schedule, and a simple invoice.',
  };
  return (['dine-in', 'takeaway', 'delivery', 'catering'] as const).map((channel) => ({
    channel: labels[channel],
    fit: brief.channels.includes(channel) ? 'high' : 'low',
    notes: brief.channels.includes(channel) ? notes[channel] : `Not selected in the brief. ${notes[channel]}`,
  }));
}

export function localBuyers(ctx: LocalContext, recommendedPrice: number): NonNullable<AiAnalysis['buyers']> {
  const top = ctx.location.top[0];
  const personas: Persona[] = ctx.category.personas.map((item) => ({ ...item, needs: [...item.needs], buyingTriggers: [...item.buyingTriggers], whereToFind: [...item.whereToFind] }));
  const totalShares = personas.reduce((sum, item) => sum + (item.estimatedSharePct ?? 0), 0);
  if (totalShares <= 0) {
    const equal = Math.floor(100 / Math.max(1, personas.length));
    personas.forEach((item) => (item.estimatedSharePct = equal));
  }
  const topThree = ctx.location.top.slice(0, 3).map((row) => row.name).join(', ');
  const baseUnits = ctx.category.demand.base;
  const monthlyRevenue = baseUnits * 26 * recommendedPrice;
  const sizingNote = `Bandung City has ${formatNumber(BANDUNG_CITY.population2024)} residents (BPS 2024). For ${ctx.location.focusLabel.toLowerCase()}, priority districts are ${topThree}. Core segments are derived from ${ctx.category.shortLabel.toLowerCase()} buyer patterns and each district's profile. Illustrative starting scale: ${baseUnits} portions/day × 26 days × ${formatCurrency(recommendedPrice)} ≈ ${formatCurrency(monthlyRevenue, { compact: true })}/month — a sales target to test, not a market size.`;
  return {
    personas: personas.slice(0, 3),
    primaryPersona: personas[0]?.name ?? 'Local daily buyer',
    sizingNote,
  };
}

export function localPricing(ctx: LocalContext, pricing: BaselinePricing): NonNullable<AiAnalysis['pricing']> {
  const { category, brief } = ctx;
  const band = category.priceBand;
  const bundles = category.menuIdeas
    .filter((item) => /bundl|paket|combo|platter|pack|subscription|souvenir|catering/i.test(`${item.role ?? ''} ${item.name}`))
    .map((item) => `${item.name}${item.price ? ` (${formatCurrency(item.price)})` : ''}`)
    .slice(0, 4);
  return {
    strategy:
      brief.targetPrice && brief.targetPrice > 0
        ? 'User target price checked against COGS and market benchmarks'
        : 'Cost-plus pricing anchored to market benchmarks (mid-market)',
    recommendedPrice: pricing.recommendedPrice,
    priceMin: pricing.priceMin,
    priceMax: pricing.priceMax,
    rationale: '',
    psychologicalPrice: pricing.recommendedPrice,
    bundleIdeas:
      bundles.length > 0
        ? bundles
        : ['Main + drink combo', 'Jumbo portion / topping upgrade', 'Sharing bundle for 2–4 people'],
    competitorBandNote: `Market price ranges for ${category.label} in Bandung (editorial estimate): budget ${formatCurrency(band.budget[0], { compact: true })}–${formatCurrency(band.budget[1], { compact: true })}, standard ${formatCurrency(band.standard[0], { compact: true })}–${formatCurrency(band.standard[1], { compact: true })}, premium ${formatCurrency(band.premium[0], { compact: true })}–${formatCurrency(band.premium[1], { compact: true })}. Validate by checking 5–10 competitors within 1–2 km.`,
  };
}

export function localPositioning(ctx: LocalContext): NonNullable<AiAnalysis['positioning']> {
  const { category, brief } = ctx;
  return {
    valueProposition: `${category.label} with ${(category.differentiators[0] ?? 'consistent quality').toLowerCase()} — positioned for buyers in ${ctx.location.top[0]?.name ?? 'Bandung'} who want ${category.description.toLowerCase()}`,
    differentiators: category.differentiators.slice(0, 5),
    menuIdeas: category.menuIdeas.slice(0, 5),
    brandingIdeas: category.brandingIdeas.slice(0, 5),
    salesChannels: fallbackSalesChannels(brief),
  };
}

export function localFinancialNotes(ctx: LocalContext, pricing: BaselinePricing): NonNullable<AiAnalysis['financialNotes']> {
  const draft = pricing.draft;
  const baseResult = pricing.baseResult;
  const breakEvenText = baseResult.breakEvenUnitsPerDay !== null ? `${Math.ceil(baseResult.breakEvenUnitsPerDay)} portions/day` : 'Not reachable yet — improve price or costs';
  const kpis: Kpi[] = [
    { name: 'Ingredient cost ratio (food cost)', target: '≤ 35% of selling price', why: 'Keeps gross margin healthy and leaves room for operating costs.' },
    { name: 'Gross margin per portion', target: `≥ ${Math.round(baseResult.grossMarginPct)}%`, why: 'Covers labor, utilities, packaging, and fixed costs.' },
    { name: 'Break-even point (BEP)', target: breakEvenText, why: 'Minimum daily sales needed to cover monthly fixed costs.' },
    { name: '30-day repeat orders', target: '≥ 30% of customers return', why: 'Acquiring a new customer costs more than keeping an existing one.' },
    { name: 'Review rating', target: '≥ 4.7/5 on Google Maps & delivery apps', why: 'Influences new buyers and marketplace ranking.' },
    { name: 'Operating cash buffer', target: '≥ 3 months of fixed costs', why: 'A cushion if early sales are slower than expected.' },
  ];
  const assumptions = [
    ...(draft.assumptions ?? []),
    `Initial monthly fixed costs are ${formatCurrency(baseResult.fixedCostsMonthlyTotal || 0)} — adjust for your location (home = IDR 0 rent) and allocation per portion.`,
  ];
  return {
    assumptions: assumptions.slice(0, 8),
    kpis,
    risks: [
      'If daily sales fall below break-even, do not add fixed costs; focus on the channel with the best net margin.',
      'Ingredient prices change; update the COGS calculator weekly or whenever supplier prices rise by more than 10%.',
      'This calculation is a planning estimate, not a profit guarantee. Validate with real sales before committing to a lease or large equipment purchase.',
    ],
  };
}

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
      method: 'List 3 hero items on 1–2 delivery platforms for 7 days with clear photos and leak-proof packaging. Calculate actual net margin per order.',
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

export function localCogsDraft(ctx: LocalContext): CogsDraft {
  return structuredClone(ctx.category.cogsDraft);
}

export function localHeuristicAnalysis(ctx: LocalContext): AiAnalysis {
  const baseline = computeBaselinePricing(ctx);
  const sourceInsights = ctx.research.signals.slice(0, 4).map((signal) => ({
    sourceId: signal.id,
    insight: `${signal.sourceName} (${signal.publishedAt ? formatDate(signal.publishedAt) : 'undated'}): "${signal.title.slice(0, 120)}". ${signal.snippet ? `${signal.snippet.slice(0, 140)}` : 'Use as market context; verify details at the original source.'}`,
  }));

  const dataGaps: string[] = [
    'Ingredient prices are estimates at Bandung market levels; verify with markets or suppliers before production.',
    'No actual sales data or primary customer research yet; demand figures are scenarios that must be tested.',
  ];
  if (ctx.research.signals.length === 0) dataGaps.push('No matching news or trend signals were found; the trend analysis relies on category and district data.');
  if (ctx.research.poiStatus === 'fallback') dataGaps.push('OpenStreetMap POI data was unavailable; culinary density uses editorial indices.');
  dataGaps.push('Social content (TikTok, Instagram, X, Google Maps) is not scraped automatically; add manual signals if you have relevant findings.');

  return {
    trend: localTrend(ctx),
    buyers: localBuyers(ctx, baseline.recommendedPrice),
    positioning: localPositioning(ctx),
    pricing: localPricing(ctx, baseline),
    cogsDraft: localCogsDraft(ctx),
    location: { topDistricts: [], strategyNote: '', channelFit: '' },
    financialNotes: localFinancialNotes(ctx, baseline),
    validation: localValidation(ctx, baseline),
    sourceInsights,
    confidence: ctx.research.signals.length >= 8 ? 'medium' : 'low',
    dataGaps,
    executiveSummary: '',
  };
}

/** Narrative fallback that depends on final calculated numbers. */
export function buildPricingRationale(args: {
  category: CategoryTemplate;
  price: number;
  result: CogsResult;
  targetMarginPct: number;
  min: number;
  max: number;
}): string {
  const { category, price, result, targetMarginPct, min, max } = args;
  const bandNote = `${formatCurrency(min, { compact: true })}–${formatCurrency(max, { compact: true })}`;
  const feePct = price > 0 ? (result.feesPerPortion / price) * 100 : 0;
  return `The ${formatCurrency(price)} price per portion sits inside the standard market range for ${category.shortLabel.toLowerCase()} (${bandNote}). Direct COGS of ${formatCurrency(result.directCostPerPortion)} per portion gives a gross profit of ${formatCurrency(result.grossProfitPerPortion)} (${formatPercent(result.grossMarginPct)}) and a net profit of ${formatCurrency(result.netProfitPerPortion)} (${formatPercent(result.netMarginPct)}) after estimated platform and variable fees of ${formatPercent(feePct, 0)}. To reach a ${targetMarginPct}% target margin after fees, the price would need to be about ${formatCurrency(result.recommendedPriceRounded)}. Break-even is ${result.breakEvenUnitsPerDay !== null ? `${Math.ceil(result.breakEvenUnitsPerDay)} portions/day` : 'not reachable with this cost structure'} with fixed costs of ${formatCurrency(result.fixedCostsMonthlyTotal, { compact: true })}/month.`;
}

export function buildLocalExecutiveSummary(args: {
  brief: IdeaBrief;
  scores: { overall: number; label: string; trend: number; margin: number; location: number };
  pricing: { recommendedPrice: number };
  result: CogsResult;
  locationTop: { name: string; hotspots: string[] }[];
  category: CategoryTemplate;
}): string {
  const { brief, scores, pricing, result, locationTop } = args;
  const top = locationTop[0];
  const base = result.scenarios.find((scenario) => scenario.key === 'base');
  const marginText = result.isValid
    ? `Gross margin is ${formatPercent(result.grossMarginPct)} and projected net profit in the realistic scenario is ${base ? `${formatCurrency(base.profitMonthly, { compact: true })}/month` : '-'} after fixed costs.`
    : 'The cost structure is not valid yet — complete the COGS draft in the Pricing & COGS tab.';
  return `"${brief.idea}" in ${brief.city} scores ${scores.overall}/100 (${scores.label}). The suggested price is ${formatCurrency(pricing.recommendedPrice)} with direct COGS of ${formatCurrency(result.directCostPerPortion)} per portion. ${marginText} Priority locations: ${locationTop.map((item) => item.name).join(', ') || 'see the Locations tab'}. First step: test taste, portion, and price with 15–20 target buyers around ${top?.hotspots[0] ?? top?.name ?? 'the priority location'} before adding fixed costs.`;
}
