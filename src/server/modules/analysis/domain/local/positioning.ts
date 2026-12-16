import type { AiAnalysis, IdeaBrief, SalesChannelFit } from '~/shared/types';
import { CHANNEL_LABELS, CHANNELS } from '~/shared/types';
import type { Channel } from '~/shared/types';
import type { LocalContext } from '~/server/modules/analysis/domain/local/types';

const CHANNEL_NOTES: Record<Channel, string> = {
  online: 'A clear product page, useful photos, fast replies, and a simple checkout flow matter most.',
  'in-person': 'Choose a visible, accessible spot with consistent hours and a welcoming setup.',
  delivery: 'Clear packaging, accurate descriptions, reliable preparation times, and delivery-ready offers matter most.',
  partnerships: 'Offer a clear partner package, simple terms, and reliable fulfillment for referral or resale partners.',
};

export function fallbackSalesChannels(brief: IdeaBrief): SalesChannelFit[] {
  return CHANNELS.map((channel) => ({
    channel: CHANNEL_LABELS[channel],
    fit: brief.channels.includes(channel) ? 'high' : 'low',
    notes: brief.channels.includes(channel) ? CHANNEL_NOTES[channel] : `Not selected in the brief. ${CHANNEL_NOTES[channel]}`,
  }));
}

export function localPositioning(ctx: LocalContext): NonNullable<AiAnalysis['positioning']> {
  const { template, brief } = ctx;
  return {
    valueProposition: `${template.label} with ${(template.differentiators[0] ?? 'a clear value proposition').toLowerCase()} — positioned for buyers in ${brief.location} who need ${template.description.toLowerCase()}`,
    differentiators: template.differentiators.slice(0, 5),
    offerIdeas: template.offerIdeas.slice(0, 5).map((offer) => ({ ...offer })),
    brandingIdeas: template.brandingIdeas.slice(0, 5),
    salesChannels: fallbackSalesChannels(brief),
  };
}
