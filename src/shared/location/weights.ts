import type { Channel, LocationComponents, LocationWeights } from '~/shared/types';

const CHANNEL_WEIGHTS: Record<Channel, LocationWeights> = {
  'dine-in': {
    audience: 0.25,
    population: 0.1,
    growth: 0.05,
    traffic: 0.25,
    competition: 0.1,
    rentAffordability: 0.1,
    access: 0.1,
    delivery: 0.05,
  },
  takeaway: {
    audience: 0.2,
    population: 0.2,
    growth: 0.05,
    traffic: 0.15,
    competition: 0.15,
    rentAffordability: 0.1,
    access: 0.05,
    delivery: 0.1,
  },
  delivery: {
    audience: 0.15,
    population: 0.25,
    growth: 0.05,
    traffic: 0.05,
    competition: 0.15,
    rentAffordability: 0.15,
    access: 0.05,
    delivery: 0.15,
  },
  catering: {
    audience: 0.25,
    population: 0.25,
    growth: 0.05,
    traffic: 0.1,
    competition: 0.1,
    rentAffordability: 0.05,
    access: 0.15,
    delivery: 0.05,
  },
};

export const DEFAULT_CHANNELS: Channel[] = ['takeaway', 'delivery', 'dine-in'];

export const COMPONENT_LABELS: Record<keyof LocationComponents, string> = {
  population: 'population base',
  growth: 'population growth',
  audience: 'buyer segment fit',
  traffic: 'commercial traffic',
  competition: 'competitive room',
  rentAffordability: 'rent affordability',
  access: 'location access',
  delivery: 'delivery readiness',
};

export const COMPONENT_ORDER: (keyof LocationComponents)[] = [
  'audience',
  'traffic',
  'population',
  'competition',
  'rentAffordability',
  'growth',
  'access',
  'delivery',
];

export const CHANNEL_FOCUS_LABEL: Record<Channel, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
  catering: 'Catering',
};

export function getChannelWeights(channels: Channel[], budget: number): { weights: LocationWeights; focusLabel: string } {
  const selected = channels.length > 0 ? channels : DEFAULT_CHANNELS;
  const base: LocationWeights = {
    population: 0,
    growth: 0,
    audience: 0,
    traffic: 0,
    competition: 0,
    rentAffordability: 0,
    access: 0,
    delivery: 0,
  };
  for (const channel of selected) {
    const weights = CHANNEL_WEIGHTS[channel];
    for (const key of Object.keys(base) as (keyof LocationWeights)[]) {
      base[key] += weights[key] / selected.length;
    }
  }
  // Smaller budgets need affordable rent; bigger budgets can afford prime locations.
  const rentModifier = budget < 15_000_000 ? 1.6 : budget < 40_000_000 ? 1.15 : budget >= 75_000_000 ? 0.7 : 1;
  base.rentAffordability *= rentModifier;
  const total = Object.values(base).reduce((sum, value) => sum + value, 0);
  const weights = {} as LocationWeights;
  for (const key of Object.keys(base) as (keyof LocationWeights)[]) {
    weights[key] = Math.round((base[key] / total) * 1000) / 1000;
  }
  const focusLabel = selected.map((channel) => CHANNEL_FOCUS_LABEL[channel]).join(' + ');
  return { weights, focusLabel };
}
