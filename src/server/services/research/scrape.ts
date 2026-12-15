import * as cheerio from 'cheerio';
import { truncate } from '~/shared/format';
import type { TextFetcher } from '~/server/services/research/http-client';

/**
 * Minimal, polite article scraper:
 *  - http/https only, private/local targets blocked (SSRF guard)
 *  - robots.txt respected (longest-match, specific user-agent group wins)
 *  - extracts title/meta/paragraphs with cheerio
 *  - never bypasses paywalls, logins, CAPTCHAs, or rate limits
 */

export class ScrapeError extends Error {
  readonly code: 'invalid_url' | 'robots' | 'fetch' | 'parse';
  constructor(code: ScrapeError['code'], message: string) {
    super(message);
    this.name = 'ScrapeError';
    this.code = code;
  }
}

export function assertSafeUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ScrapeError('invalid_url', 'Invalid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ScrapeError('invalid_url', 'Only http/https URLs are supported.');
  }
  if (url.username || url.password) {
    throw new ScrapeError('invalid_url', 'URLs with embedded credentials are not allowed.');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const blocked =
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === 'metadata.google.internal' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  if (blocked) throw new ScrapeError('invalid_url', 'Local or private addresses cannot be scraped.');
  return url;
}

/* ----------------------------- robots.txt -------------------------------- */

interface RobotsRule {
  allow: boolean;
  path: string;
}

function parseRobotsGroups(txt: string, agent: string): RobotsRule[] {
  const lines = txt
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);
  const groups: { agents: string[]; rules: RobotsRule[] }[] = [];
  let current: { agents: string[]; rules: RobotsRule[] } | null = null;
  let lastWasAgent = false;

  for (const line of lines) {
    const index = line.indexOf(':');
    if (index === -1) continue;
    const key = line.slice(0, index).trim().toLowerCase();
    const value = line.slice(index + 1).trim();
    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === 'disallow' || key === 'allow') {
      if (!current) continue;
      lastWasAgent = false;
      if (value === '') continue;
      current.rules.push({ allow: key === 'allow', path: value });
    } else {
      lastWasAgent = false;
    }
  }

  const wanted = agent.toLowerCase();
  const specific = groups.filter((group) => group.agents.some((name) => name !== '*' && wanted.includes(name)));
  const wildcard = groups.filter((group) => group.agents.includes('*'));
  return (specific.length > 0 ? specific : wildcard).flatMap((group) => group.rules);
}

function ruleMatches(rulePath: string, path: string): boolean {
  const anchored = rulePath.endsWith('$');
  const raw = anchored ? rulePath.slice(0, -1) : rulePath;
  const regex = new RegExp(
    '^' +
      raw
        .split('*')
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*') +
      (anchored ? '$' : ''),
  );
  return regex.test(path);
}

/** Evaluate robots.txt for a path using the longest-match rule (RFC 9309 style). */
export function isAllowedByRobots(robotsTxt: string, pathWithQuery: string, agent = 'PasarPilot'): boolean {
  if (!robotsTxt || !robotsTxt.trim()) return true;
  const rules = parseRobotsGroups(robotsTxt, agent);
  let best: { allow: boolean; length: number } | null = null;
  for (const rule of rules) {
    if (!ruleMatches(rule.path, pathWithQuery)) continue;
    const length = rule.path.length;
    if (!best || length > best.length || (length === best.length && rule.allow)) best = { allow: rule.allow, length };
  }
  return best ? best.allow : true;
}

async function getRobots(origin: string, fetcher: TextFetcher, refresh = false): Promise<string> {
  const result = await fetcher(`${origin}/robots.txt`, {
    ttlMs: 6 * 60 * 60_000,
    timeoutMs: 6_000,
    refresh,
    headers: { accept: 'text/plain, */*;q=0.5' },
  });
  return result.ok && result.text ? result.text : '';
}

/* ----------------------------- HTML extraction --------------------------- */

export interface ScrapedArticle {
  url: string;
  title: string;
  siteName: string;
  description?: string;
  content: string;
  publishedAt?: string;
  fetchedAt: string;
}

export function extractArticleFromHtml(html: string, url: string): ScrapedArticle {
  const $ = cheerio.load(html);
  const siteName = $('meta[property="og:site_name"]').attr('content')?.trim() || new URL(url).hostname.replace(/^www\./, '');
  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('h1').first().text().trim() ||
    $('title').text().trim() ||
    siteName;
  const description =
    $('meta[property="og:description"]').attr('content')?.trim() ||
    $('meta[name="description"]').attr('content')?.trim() ||
    undefined;
  const publishedRaw =
    $('meta[property="article:published_time"]').attr('content') ||
    $('meta[name="article:published_time"]').attr('content') ||
    $('meta[name="pubdate"]').attr('content') ||
    $('time[datetime]').first().attr('datetime') ||
    '';
  const publishedDate = publishedRaw ? new Date(publishedRaw) : null;

  $('script, style, noscript, svg, iframe, nav, header, footer, aside, form, button').remove();

  const candidates = ['article', 'main', '[role="main"]', '.article-content', '.entry-content', '.post-content', 'body'];
  let bestText = '';
  for (const selector of candidates) {
    const element = $(selector).first();
    if (!element.length) continue;
    const paragraphs: string[] = [];
    const seen = new Set<string>();
    element.find('p, h2, h3, li').each((_, node) => {
      const text = $(node).text().replace(/\s+/g, ' ').trim();
      if (text.length < 35 || seen.has(text)) return;
      seen.add(text);
      paragraphs.push(text);
    });
    const text = paragraphs.join('\n').trim() || element.text().replace(/\s+/g, ' ').trim();
    if (text.length > bestText.length) bestText = text;
    if (bestText.length > 600 && selector !== 'body') break;
  }

  return {
    url,
    title: title.replace(/\s+/g, ' ').slice(0, 220),
    siteName,
    ...(description ? { description: description.replace(/\s+/g, ' ').slice(0, 400) } : {}),
    content: truncate(bestText, 6000),
    ...(publishedDate && !Number.isNaN(publishedDate.getTime()) ? { publishedAt: publishedDate.toISOString() } : {}),
    fetchedAt: new Date().toISOString(),
  };
}

export type ScrapeResult =
  { ok: true; article: ScrapedArticle; robotsAllowed: boolean } | { ok: false; error: string; code?: ScrapeError['code'] };

export async function scrapeArticle(
  inputUrl: string,
  fetcher: TextFetcher,
  options: { refresh?: boolean; ignoreRobots?: boolean } = {},
): Promise<ScrapeResult> {
  let url: URL;
  try {
    url = assertSafeUrl(inputUrl);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid URL', code: 'invalid_url' };
  }

  let robotsAllowed = true;
  if (!options.ignoreRobots) {
    try {
      const robots = await getRobots(url.origin, fetcher, options.refresh);
      robotsAllowed = isAllowedByRobots(robots, url.pathname + url.search, 'PasarPilot');
    } catch {
      robotsAllowed = true;
    }
    if (!robotsAllowed) {
      return {
        ok: false,
        code: 'robots',
        error:
          'This site’s robots.txt disallows automated fetching of that page. Paste the text or a summary manually as a signal.',
      };
    }
  }

  const result = await fetcher(url.toString(), {
    ttlMs: 60 * 60_000,
    timeoutMs: 10_000,
    refresh: options.refresh,
    headers: { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' },
  });
  if (!result.ok || !result.text) {
    return { ok: false, code: 'fetch', error: `Failed to fetch page: ${result.error ?? 'no response'}` };
  }
  if (!/<html/i.test(result.text.slice(0, 600))) {
    return { ok: false, code: 'parse', error: 'The page is not an HTML article; paste a summary manually.' };
  }
  try {
    const article = extractArticleFromHtml(result.text, url.toString());
    return { ok: true, article, robotsAllowed };
  } catch (error) {
    return { ok: false, code: 'parse', error: error instanceof Error ? error.message : 'Failed to read page' };
  }
}
