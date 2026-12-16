import type { Channel, LocationComponents, LocationWeights } from '~/shared/types';

const CHANNEL_WEIGHTS: Record<Channel, LocationWeights> = {
  online: {
    marketActivity: 0.25,
    competition: 0.25,
    access: 0.15,
    audienceFit: 0.35,
  },
  'in-person': {
    marketActivity: 0.35,
    competition: 0.2,
    access: 0.3,
    audienceFit: 0.15,
  },
  delivery: {
    marketActivity: 0.3,
    competition: 0.25,
    access: 0.3,
    audienceFit: 0.15,
  },
  partnerships: {
    marketActivity: 0.25,
    competition: 0.25,
    access: 0.15,
    audienceFit: 0.35,
  },
};

export const DEFAULT_CHANNELS: Channel[] = ['online', 'in-person', 'delivery'];

export const COMPONENT_LABELS: Record<keyof LocationComponents, string> = {
  marketActivity: 'market activity',
  competition: 'competitive room',
  access: 'access',
  audienceFit: 'audience fit',
};

export const COMPONENT_ORDER: (keyof LocationComponents)[] = ['marketActivity', 'competition', 'access', 'audienceFit'];

export const CHANNEL_FOCUS_LABEL: Record<Channel, string> = {
  online: 'Online',
  'in-person': 'In person',
  delivery: 'Delivery',
  partnerships: 'Partnerships',
};

export function getChannelWeights(channels: Channel[], budget: number): { weights: LocationWeights; focusLabel: string } {
  const selected = channels.length > 0 ? channels : DEFAULT_CHANNELS;
  const base: LocationWeights = {
    marketActivity: 0,
    competition: 0,
    access: 0,
    audienceFit: 0,
  };
  for (const channel of selected) {
    const weights = CHANNEL_WEIGHTS[channel];
    for (const key of Object.keys(base) as (keyof LocationWeights)[]) {
      base[key] += weights[key] / selected.length;
    }
  }
  // Smaller budgets put a little more emphasis on easy access; larger budgets can prioritize activity.
  if (budget > 0 && budget < 2_000) base.access *= 1.5;
  else if (budget > 0 && budget < 10_000) base.access *= 1.2;
  else if (budget >= 50_000) base.marketActivity *= 1.1;

  const total = Object.values(base).reduce((sum, value) => sum + value, 0);
  const keys = Object.keys(base) as (keyof LocationWeights)[];
  const weights = {} as LocationWeights;
  for (const key of keys) {
    weights[key] = Math.round((base[key] / total) * 1000) / 1000;
  }
  // Absorb rounding drift into the largest weight so weights always sum to exactly 1.
  const largest = keys.reduce((best, key) => (weights[key] > weights[best] ? key : best), keys[0]!);
  const roundedTotal = keys.reduce((sum, key) => sum + weights[key], 0);
  weights[largest] = Math.round((weights[largest] + (1 - roundedTotal)) * 1000) / 1000;
  const focusLabel = selected.map((channel) => CHANNEL_FOCUS_LABEL[channel]).join(' + ');
  return { weights, focusLabel };
}
