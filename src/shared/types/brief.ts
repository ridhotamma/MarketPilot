/** Brief input and shared channel constants. */

export type Channel = 'dine-in' | 'takeaway' | 'delivery' | 'catering';

export const CHANNEL_LABELS: Record<Channel, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
  catering: 'Catering',
};

export const CHANNELS: Channel[] = ['dine-in', 'takeaway', 'delivery', 'catering'];

export interface ManualSignalInput {
  title?: string;
  url?: string;
  text?: string;
}

export interface IdeaBrief {
  idea: string;
  categoryId: string;
  city: string;
  budget: number;
  targetPrice?: number;
  channels: Channel[];
  notes?: string;
  manualSignals?: ManualSignalInput[];
}

export interface PriceBand {
  budget: [number, number];
  standard: [number, number];
  premium: [number, number];
}

/* -------------------------------------------------------------------------- */
/* COGS / pricing                                                             */
