import type { Channel, IdeaBrief, ManualSignalInput } from '~/shared/types';
import { CHANNELS } from '~/shared/types';
import { BANDUNG_DISTRICTS } from '~/shared/data/bandung';
import { CATEGORIES, detectCategory } from '~/shared/data/categories';
import { clamp, toNumber, truncate } from '~/shared/format';

export const REPORT_VERSION = '0.2.0';

export class InputError extends Error {
  readonly code = 'invalid_input';
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

const DEFAULT_CHANNELS: Channel[] = ['takeaway', 'delivery', 'dine-in'];

/**
 * Sanitize and normalize an already shape-validated brief.
 * The API layer validates types and limits with TypeBox; this function trims text,
 * rejects unsupported cities, resolves the category, and normalizes numbers.
 */
export function normalizeBrief(raw: unknown): IdeaBrief {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new InputError('Invalid brief format.');
  }
  const input = raw as Record<string, unknown>;
  const idea = String(input.idea ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (idea.length < 3) throw new InputError('Describe your business idea in at least 3 characters.');
  if (idea.length > 400) throw new InputError('The business idea is too long (maximum 400 characters).');

  const requestedCategory = typeof input.categoryId === 'string' ? input.categoryId.trim() : '';
  const categoryId =
    requestedCategory && requestedCategory !== 'auto' && CATEGORIES.some((category) => category.id === requestedCategory)
      ? requestedCategory
      : detectCategory(idea).id;

  const rawCity = typeof input.city === 'string' ? input.city.trim() : 'Bandung City';
  if (rawCity && !/bandung/i.test(rawCity)) {
    throw new InputError('This version supports Bandung City only. Select Bandung City to continue.');
  }

  const budget = clamp(Math.round(toNumber(input.budget, 10_000_000)), 0, 1_000_000_000_000);

  const priceValue = input.targetPrice === undefined || input.targetPrice === null ? undefined : toNumber(input.targetPrice, 0);
  const targetPrice = priceValue !== undefined && priceValue > 0 ? clamp(Math.round(priceValue), 500, 100_000_000) : undefined;

  const rawChannels = Array.isArray(input.channels) ? input.channels : [];
  const channels = CHANNELS.filter((channel) => rawChannels.includes(channel));
  const finalChannels = channels.length > 0 ? channels : [...DEFAULT_CHANNELS];

  const notes = typeof input.notes === 'string' && input.notes.trim() ? truncate(input.notes.trim(), 800) : undefined;

  const rawManual = Array.isArray(input.manualSignals) ? input.manualSignals : [];
  const manualSignals: ManualSignalInput[] = rawManual
    .slice(0, 3)
    .map((item) => {
      const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const url =
        typeof entry.url === 'string' && /^https?:\/\//i.test(entry.url.trim()) ? entry.url.trim().slice(0, 500) : undefined;
      const text = typeof entry.text === 'string' && entry.text.trim() ? truncate(entry.text.trim(), 1200) : undefined;
      const title = typeof entry.title === 'string' && entry.title.trim() ? truncate(entry.title.trim(), 200) : undefined;
      return {
        ...(title ? { title } : {}),
        ...(url ? { url } : {}),
        ...(text ? { text } : {}),
      };
    })
    .filter((item) => item.url || item.text || item.title);

  return {
    idea,
    categoryId,
    city: 'Bandung City',
    budget,
    ...(targetPrice !== undefined ? { targetPrice } : {}),
    channels: finalChannels,
    ...(notes ? { notes } : {}),
    ...(manualSignals.length > 0 ? { manualSignals } : {}),
  };
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

const DISTRICT_BY_NAME = new Map(BANDUNG_DISTRICTS.map((district) => [normalizeName(district.name), district]));

/** Match loose AI spellings ("Kecamatan Coblong, Bandung", "Ujung Berung") to official districts. */
export function matchDistrictName(name: string) {
  const normalized = normalizeName(name);
  const candidates = new Set([
    normalized,
    normalized.replace(/^kecamatan/, ''),
    normalized.replace(/^kec/, ''),
    normalized.replace(/bandung$/, ''),
    normalized.replace(/^kecamatan/, '').replace(/bandung$/, ''),
    normalized.replace(/^kec/, '').replace(/bandung$/, ''),
  ]);
  for (const candidate of candidates) {
    const match = DISTRICT_BY_NAME.get(candidate);
    if (match) return match;
  }
  return undefined;
}

export function scoreLabel(overall: number): string {
  if (overall >= 75) return 'Strong opportunity';
  if (overall >= 65) return 'Promising — validate quickly';
  if (overall >= 55) return 'Reasonably promising';
  if (overall >= 45) return 'Needs caution';
  return 'High risk';
}
