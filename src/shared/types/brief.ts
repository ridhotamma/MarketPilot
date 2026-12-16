/** Brief input and shared channel constants. */

export type Channel = 'online' | 'in-person' | 'delivery' | 'partnerships';

export const CHANNEL_LABELS: Record<Channel, string> = {
  online: 'Online',
  'in-person': 'In person',
  delivery: 'Delivery',
  partnerships: 'Partnerships',
};

export const CHANNELS: Channel[] = ['online', 'in-person', 'delivery', 'partnerships'];

export interface ManualSignalInput {
  title?: string;
  url?: string;
  text?: string;
}

export interface IdeaBrief {
  idea: string;
  categoryId: string;
  location: string;
  /** ISO 3166-1 alpha-2 region code used for news and trends feeds (defaults to US). */
  regionCode: string;
  budget: number;
  targetPrice?: number;
  channels: Channel[];
  notes?: string;
  manualSignals?: ManualSignalInput[];
  /** Optional candidate neighborhoods / areas / market segments to compare. */
  areas?: string[];
}

export interface PriceBand {
  budget: [number, number];
  standard: [number, number];
  premium: [number, number];
}
