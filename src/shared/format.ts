/** Shared formatting & numeric helpers (safe for server and browser). */

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Coerce messy numeric input ("1,299", "1299.5", "1.299,5") to a finite number. */
export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    let cleaned = trimmed.replace(/[^0-9.,-]/g, '');
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma !== -1 && lastDot !== -1) {
      // Treat the right-most separator as decimal separator if it has 1–2 trailing digits.
      const decimalSep = lastComma > lastDot ? ',' : '.';
      const thousandSep = decimalSep === ',' ? '.' : ',';
      cleaned = cleaned.split(thousandSep).join('');
      if (decimalSep === ',') cleaned = cleaned.replace(',', '.');
    } else if (lastComma !== -1) {
      const decimals = cleaned.length - lastComma - 1;
      cleaned = decimals > 0 && decimals <= 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
    } else if (lastDot !== -1) {
      const decimals = cleaned.length - lastDot - 1;
      if (!(decimals > 0 && decimals <= 2 && /^-?\d{1,3}\.\d{1,2}$/.test(cleaned))) {
        cleaned = cleaned.replace(/\./g, '');
      }
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function roundTo(value: number, step: number): number {
  if (!Number.isFinite(value) || step <= 0) return 0;
  return Math.round(value / step) * step;
}

/** Round a price up to a friendly price point, without assuming a currency. */
export function roundToNicePrice(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  let step: number;
  if (value >= 100_000) step = 1_000;
  else if (value >= 10_000) step = 100;
  else if (value >= 1_000) step = 50;
  else if (value >= 100) step = 10;
  else step = 1;
  return Math.ceil(value / step) * step;
}

function formatDecimal(value: number, maxDecimals: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: maxDecimals });
}

/** Format a plain amount using the user's local currency context (no hardcoded symbol). */
export function formatAmount(value: number, options: { compact?: boolean; decimals?: boolean } = {}): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (options.compact) {
    if (abs >= 1_000_000_000) return `${sign}${formatDecimal(abs / 1_000_000_000, 2)}B`;
    if (abs >= 1_000_000) return `${sign}${formatDecimal(abs / 1_000_000, 2)}M`;
    if (abs >= 1_000) return `${sign}${formatDecimal(abs / 1_000, 1)}K`;
    return `${sign}${formatDecimal(abs, options.decimals ? 2 : 0)}`;
  }
  const fractionDigits = options.decimals ? 2 : 0;
  if (fractionDigits === 0) {
    return `${sign}${Math.round(abs).toLocaleString('en-US')}`;
  }
  const rounded = Math.round(abs * 100) / 100;
  return `${sign}${rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}%`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function createId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null, options: { withTime?: boolean } = {}): string {
  const date = parseDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(options.withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  });
}

export function formatRelativeDate(value?: string | null): string {
  const date = parseDate(value);
  if (!date) return '';
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

/** Deterministic pseudo-random number from a string seed (0–1). */
export function seededRandom(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 100000) / 100000;
}
