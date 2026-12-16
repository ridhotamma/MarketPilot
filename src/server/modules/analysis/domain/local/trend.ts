import type { AiAnalysis, ResearchSignal, TrendDriver, RiskItem } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { clamp, formatCurrency, formatDate, formatNumber, formatPercent } from '~/shared/format';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';

function detectSignalTone(signals: ResearchSignal[]): { positive: number; negative: number; negativeTitles: string[] } {
  const positiveWords = [
    'viral',
    'naik',
    'tren',
    'permintaan',
    'peluang',
    'bertumbuh',
    'ekspansi',
    'ramai',
    'favorit',
    'digemari',
    'laris',
    'meningkat',
    'investasi',
    'growth',
    'demand',
    'popular',
    'booming',
    'surge',
  ];
  const negativeWords = [
    'sepi',
    'tutup',
    'bangkrut',
    'rugi',
    'penurunan',
    'menurun',
    'jenuh',
    'gagal',
    'phk',
    'anjlok',
    'merosot',
    'gulung tikar',
    'decline',
    'closure',
    'slump',
    'layoff',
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
      detail: `Prominent topics: ${research.topKeywords
        .slice(0, 6)
        .map((k) => k.word)
        .join(', ')}. Use them as messaging input, not as demand figures.`,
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
      mitigation:
        'Choose a clearly visible differentiator (taste, portion, packaging, or opening hours), then benchmark prices against 5–10 competitors within 1–2 km.',
    },
    {
      title: 'Ingredient price volatility',
      severity: 'medium',
      detail:
        'Chicken, eggs, cooking oil, milk, and fresh produce move seasonally and can erode margin unless prices are adjusted.',
      mitigation: 'Compare 2–3 suppliers or markets, record weekly prices, and keep a 5–10% buffer in ingredient costs.',
    },
    {
      title: 'Fixed costs and rent burden',
      severity: brief.budget < 15_000_000 ? 'high' : 'medium',
      detail: `Starting budget ${formatCurrency(brief.budget, { compact: true })} against estimated fixed costs of ${formatCurrency(totalFixedFromDraft(category), { compact: true })}/month. Rent is the biggest risk if early sales miss target.`,
      mitigation:
        'Start from home, pop-ups, or pre-orders, or share space under a revenue-share deal. Do not sign a long lease before proving break-even.',
    },
  ];
  if (brief.channels.includes('delivery')) {
    risks.push({
      title: 'Delivery platform commissions',
      severity: 'medium',
      detail:
        'Marketplace commissions of 15–25% can cut margin. The calculator uses a blended estimate; check actual commission tiers in the merchant dashboard.',
      mitigation:
        'Set a delivery-specific price or minimum order, push direct orders through WhatsApp/Instagram, and review net margin per channel weekly.',
    });
  }
  if (negativeTitles.length > 0) {
    risks.push({
      title: 'Negative news signals',
      severity: negative >= 3 ? 'high' : 'medium',
      detail: `Found ${negative} negative-toned signals, e.g. "${negativeTitles[0]!.slice(0, 90)}". This may indicate saturation or cost pressure in the segment.`,
      mitigation:
        'Read the original source, check whether the trend is local or national, and consider a more cost-efficient positioning.',
    });
  }

  const bundleIdea = category.menuIdeas.find((item) => /bundl|paket|combo|platter|pack/i.test(`${item.role ?? ''} ${item.name}`));
  const opportunities: string[] = [
    ...category.differentiators.slice(0, 3).map((item) => `Differentiator: ${item}`),
    bundleIdea
      ? `Bundle idea: ${bundleIdea.name} to lift average order value.`
      : 'Bundle a main item with a drink to lift average order value.',
  ];

  return {
    score,
    verdict,
    stage,
    drivers: drivers.slice(0, 5),
    risks: risks.slice(0, 5),
    opportunities: opportunities.slice(0, 5),
  };
}

function totalFixedFromDraft(category: CategoryTemplate): number {
  const fixed = category.cogsDraft.fixedCostsMonthly ?? {};
  return (
    (fixed.rent ?? 0) +
    (fixed.salaries ?? 0) +
    (fixed.utilities ?? 0) +
    (fixed.equipmentDepreciation ?? 0) +
    (fixed.marketing ?? 0) +
    (fixed.other ?? 0)
  );
}
