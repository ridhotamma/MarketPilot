import { createHash } from 'node:crypto';
import type { HttpCacheRepository, TextFetcher } from '~/server/modules/research/application/ports';

export const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 MarketPilot/0.2';

export function cacheKeyFor(url: string, method = 'GET', body?: string): string {
  return createHash('sha256')
    .update(`${method}:${url}:${body ?? ''}`)
    .digest('hex');
}

/**
 * Creates a polite HTTP text fetcher backed by the SQLite `http_cache` table.
 * Failed live requests fall back to any stale cached response for that URL.
 */
export function createCachedTextFetcher(
  cache: HttpCacheRepository,
  defaults: { offline?: boolean; userAgent?: string } = {},
): TextFetcher {
  const defaultUserAgent = defaults.userAgent ?? BROWSER_USER_AGENT;
  return async (url, options = {}) => {
    if (defaults.offline) return { ok: false, fromCache: false, error: 'Offline mode is enabled' };

    const {
      ttlMs = 15 * 60_000,
      timeoutMs = 12_000,
      headers = {},
      refresh = false,
      method = 'GET',
      body,
      noCache = false,
      cacheIf,
    } = options;
    const key = cacheKeyFor(url, method, body);
    const now = Date.now();
    const cached = noCache ? null : cache.get(key);

    if (cached && !refresh && cached.expiresAt > now && cached.status >= 200 && cached.status < 300) {
      return { ok: true, text: cached.body, status: cached.status, fromCache: true };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'user-agent': defaultUserAgent,
          accept: 'application/rss+xml, application/xml, text/xml, application/json, text/html;q=0.8, */*;q=0.5',
          'accept-language': 'id-ID,id;q=0.9,en;q=0.6',
          ...headers,
        },
        body,
        signal: controller.signal,
        redirect: 'follow',
      });
      const text = await response.text();
      if (response.ok) {
        if (!noCache && (!cacheIf || cacheIf(text))) {
          cache.set({ cacheKey: key, url, status: response.status, body: text, fetchedAt: now, expiresAt: now + ttlMs });
        }
        return { ok: true, text, status: response.status, fromCache: false };
      }
      if (cached && cached.status >= 200 && cached.status < 300) {
        return { ok: true, text: cached.body, status: cached.status, fromCache: true, stale: true };
      }
      return { ok: false, status: response.status, fromCache: false, error: `HTTP ${response.status}` };
    } catch (error) {
      if (cached && cached.status >= 200 && cached.status < 300) {
        return { ok: true, text: cached.body, status: cached.status, fromCache: true, stale: true };
      }
      const aborted = error instanceof DOMException && error.name === 'AbortError';
      return {
        ok: false,
        fromCache: false,
        error: aborted
          ? `Timed out after ${Math.round(timeoutMs / 1000)}s`
          : error instanceof Error
            ? error.message
            : String(error),
      };
    } finally {
      clearTimeout(timer);
    }
  };
}
