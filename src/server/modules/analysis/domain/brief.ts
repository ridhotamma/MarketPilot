import type { AreaScore, Channel, IdeaBrief, ManualSignalInput } from '~/shared/types';
import { CHANNELS } from '~/shared/types';
import { BUSINESS_TEMPLATES, detectTemplate } from '~/shared/data/templates';
import { clamp, slugify, toNumber, truncate } from '~/shared/format';
import { normalizeAreaKey } from '~/shared/location';

export const REPORT_VERSION = '0.2.0';

export class InputError extends Error {
  readonly code = 'invalid_input';
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

const DEFAULT_CHANNELS: Channel[] = ['online', 'in-person', 'delivery'];

/** Sanitize and normalize an already shape-validated brief. */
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

  const requestedTemplate = typeof input.categoryId === 'string' ? input.categoryId.trim() : '';
  const templateId =
    requestedTemplate && requestedTemplate !== 'auto' && BUSINESS_TEMPLATES.some((template) => template.id === requestedTemplate)
      ? requestedTemplate
      : detectTemplate(idea).id;

  const location = String(input.location ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!location) throw new InputError('Enter a location (city, region, or market area).');
  if (location.length > 120) throw new InputError('The location is too long (maximum 120 characters).');

  const rawRegion = typeof input.regionCode === 'string' ? input.regionCode.trim().toUpperCase() : '';
  if (rawRegion && !/^[A-Z]{2}$/.test(rawRegion)) {
    throw new InputError('Region code must be a 2-letter ISO country code, e.g. US.');
  }
  const regionCode = rawRegion || 'US';

  const budget = clamp(Math.round(toNumber(input.budget, 10_000)), 0, 1_000_000_000);

  const priceValue = input.targetPrice === undefined || input.targetPrice === null ? undefined : toNumber(input.targetPrice, 0);
  const targetPrice = priceValue !== undefined && priceValue > 0 ? clamp(Math.round(priceValue), 1, 1_000_000_000) : undefined;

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

  const rawAreas = Array.isArray(input.areas) ? input.areas : [];
  const seenAreas = new Set<string>();
  const areas: string[] = [];
  for (const value of rawAreas.slice(0, 8)) {
    if (typeof value !== 'string') continue;
    const area = value.replace(/\s+/g, ' ').trim().slice(0, 80);
    const key = normalizeAreaKey(area);
    if (!key || seenAreas.has(key)) continue;
    seenAreas.add(key);
    areas.push(area);
  }

  return {
    idea,
    categoryId: templateId,
    location,
    regionCode,
    budget,
    ...(targetPrice !== undefined ? { targetPrice } : {}),
    channels: finalChannels,
    ...(notes ? { notes } : {}),
    ...(manualSignals.length > 0 ? { manualSignals } : {}),
    ...(areas.length > 0 ? { areas } : {}),
  };
}

/** Match loose AI area names ("Downtown, Austin", "downtown austin") to a scored candidate area. */
export function matchAreaName<T extends Pick<AreaScore, 'id' | 'name'>>(name: string, rows: T[]): T | undefined {
  const key = normalizeAreaKey(name);
  if (!key) return undefined;
  const slug = slugify(name);
  const exact = rows.find((row) => normalizeAreaKey(row.name) === key || (slug && row.id === slug));
  if (exact) return exact;
  if (key.length < 3) return undefined;
  return rows.find((row) => {
    const candidate = normalizeAreaKey(row.name);
    return candidate.length >= 3 && (key.includes(candidate) || candidate.includes(key));
  });
}

export function scoreLabel(overall: number): string {
  if (overall >= 75) return 'Strong opportunity';
  if (overall >= 65) return 'Promising — validate quickly';
  if (overall >= 55) return 'Reasonably promising';
  if (overall >= 45) return 'Needs caution';
  return 'High risk';
}
