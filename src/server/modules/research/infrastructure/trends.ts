import * as cheerio from 'cheerio';
import { parseDate } from '~/shared/format';
import type { TextFetcher } from '~/server/modules/research/application/ports';
import { cleanGoogleNewsTitle, normalizeRegionCode, stripHtml } from '~/server/modules/research/infrastructure/rss';

export interface TrendItem {
  keyword: string;
  approxTraffic?: string;
  publishedAt?: string;
  link?: string;
  newsTitle?: string;
  newsUrl?: string;
}

/** Parse Google Trends "Daily Search Trends" RSS (trends.google.com/trending/rss?geo=US). */
export function parseTrendsRss(xml: string): TrendItem[] {
  if (!xml) return [];
  let $: cheerio.CheerioAPI;
  try {
    $ = cheerio.load(xml, { xmlMode: true });
  } catch {
    return [];
  }
  const items: TrendItem[] = [];
  $('item').each((_, element) => {
    const node = $(element);
    const keyword = node.children('title').first().text().trim();
    if (!keyword) return;
    const traffic =
      node.children('ht\\:approx_traffic').first().text().trim() || node.find('approx_traffic').first().text().trim();
    const pubDate = node.children('pubDate').first().text().trim();
    const link = node.children('link').first().text().trim();
    const newsItem = node.children('ht\\:news_item').first();
    const newsTitle =
      newsItem.children('ht\\:news_item_title').first().text().trim() || newsItem.find('news_item_title').first().text().trim();
    const newsUrl =
      newsItem.children('ht\\:news_item_url').first().text().trim() || newsItem.find('news_item_url').first().text().trim();
    const published = parseDate(pubDate);
    items.push({
      keyword,
      ...(traffic ? { approxTraffic: traffic } : {}),
      ...(published ? { publishedAt: published.toISOString() } : {}),
      ...(link ? { link } : {}),
      ...(newsTitle ? { newsTitle: cleanGoogleNewsTitle(stripHtml(newsTitle)) } : {}),
      ...(newsUrl ? { newsUrl } : {}),
    });
  });
  return items;
}

export async function fetchGoogleTrends(
  geo: string,
  fetcher: TextFetcher,
  options: { refresh?: boolean } = {},
): Promise<{ ok: boolean; items: TrendItem[]; error?: string; geo: string }> {
  const region = normalizeRegionCode(geo);
  const url = `https://trends.google.com/trending/rss?geo=${encodeURIComponent(region)}`;
  const result = await fetcher(url, {
    ttlMs: 30 * 60_000,
    timeoutMs: 10_000,
    refresh: options.refresh,
    headers: { accept: 'application/rss+xml, application/xml, text/xml, */*;q=0.5' },
  });
  if (!result.ok || !result.text) {
    return { ok: false, items: [], error: result.error ?? 'Failed to fetch Google Trends RSS', geo: region };
  }
  const items = parseTrendsRss(result.text);
  return {
    ok: items.length > 0,
    items,
    geo: region,
    ...(items.length === 0 ? { error: 'Unrecognized trends format' } : {}),
  };
}
