import type { ScrapeError } from '~/server/modules/research/domain/scraping-policy';
import { assertSafeUrl, isAllowedByRobots } from '~/server/modules/research/domain/scraping-policy';
import { extractArticleFromHtml, type ScrapedArticle } from '~/server/modules/research/infrastructure/article-extractor';
import type { TextFetcher } from '~/server/modules/research/application/ports';

async function getRobots(origin: string, fetcher: TextFetcher, refresh = false): Promise<string> {
  const result = await fetcher(`${origin}/robots.txt`, {
    ttlMs: 6 * 60 * 60_000,
    timeoutMs: 6_000,
    refresh,
    headers: { accept: 'text/plain, */*;q=0.5' },
  });
  return result.ok && result.text ? result.text : '';
}

export type ScrapeResult =
  { ok: true; article: ScrapedArticle; robotsAllowed: boolean } | { ok: false; error: string; code?: ScrapeError['code'] };

export interface ScrapeOptions {
  refresh?: boolean;
  ignoreRobots?: boolean;
}

export async function scrapeArticle(inputUrl: string, fetcher: TextFetcher, options: ScrapeOptions = {}): Promise<ScrapeResult> {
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
      robotsAllowed = isAllowedByRobots(robots, url.pathname + url.search, 'MarketPilot');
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
