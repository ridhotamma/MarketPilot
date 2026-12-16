import type { AiAnalysis, IdeaBrief, SalesChannelFit } from '~/shared/types';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';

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
