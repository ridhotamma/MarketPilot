import * as cheerio from 'cheerio';
import { parseDate, truncate } from '~/shared/format';
import type { TextFetcher } from '~/server/modules/research/application/ports';

export interface FeedItem {
  title: string;
  link?: string;
  summary?: string;
  publishedAt?: string;
  sourceName?: string;
}

function cleanWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function stripHtml(html: string): string {
  if (!html) return '';
  try {
    const $ = cheerio.load(`<div id="root">${html}</div>`);
    return cleanWhitespace($('#root').text());
  } catch {
    return cleanWhitespace(html.replace(/<[^>]+>/g, ' '));
  }
}

/** Convert an RSS/Atom document into normalized feed items. Never throws on partial data. */
export function parseFeed(xml: string): FeedItem[] {
  if (!xml || !/<(rss|feed|rdf:RDF)/i.test(xml)) return [];
  let $: cheerio.CheerioAPI;
  try {
    $ = cheerio.load(xml, { xmlMode: true });
  } catch {
    return [];
  }

  const items: FeedItem[] = [];
  const pushItem = (raw: Omit<FeedItem, 'title'> & { title: string }) => {
    const title = cleanWhitespace(raw.title);
    if (!title) return;
    const published = raw.publishedAt ? parseDate(raw.publishedAt) : null;
    items.push({
      title,
      link: raw.link?.trim() || undefined,
      summary: raw.summary ? truncate(cleanWhitespace(raw.summary), 420) : undefined,
      ...(published ? { publishedAt: published.toISOString() } : {}),
      ...(raw.sourceName ? { sourceName: cleanWhitespace(raw.sourceName) } : {}),
    });
  };

  // RSS 2.0 / RDF
  $('item').each((_, element) => {
    const node = $(element);
    const title = node.children('title').first().text() || node.find('title').first().text();
    const link = node.children('link').first().text() || node.find('link').first().text();
    const description =
      node.children('description').first().text() ||
      node.children('content\\:encoded').first().text() ||
      node.find('encoded').first().text();
    const pubDate =
      node.children('pubDate').first().text() ||
      node.children('dc\\:date').first().text() ||
      node.find('date').first().text() ||
      node.children('published').first().text();
    const source = node.children('source').first().text();
    pushItem({
      title,
      link,
      summary: description ? stripHtml(description) : undefined,
      publishedAt: pubDate?.trim() || undefined,
      sourceName: source || undefined,
    });
  });

  // Atom
  if (items.length === 0) {
    $('entry').each((_, element) => {
      const node = $(element);
      const title = node.children('title').first().text();
      const linkElement = node
        .children('link')
        .filter((__, linkNode) => {
          const rel = $(linkNode).attr('rel');
          return !rel || rel === 'alternate';
        })
        .first();
      const link = linkElement.attr('href') || node.children('link').first().attr('href') || node.children('id').first().text();
      const summary = node.children('summary').first().text() || node.children('content').first().text() || '';
      const published = node.children('published').first().text() || node.children('updated').first().text();
      const author = node.children('author').first().find('name').first().text();
      pushItem({
        title,
        link,
        summary: summary ? stripHtml(summary) : undefined,
        publishedAt: published || undefined,
        sourceName: author || undefined,
      });
    });
  }

  return items;
}

export function cleanGoogleNewsTitle(title: string, sourceName?: string): string {
  const trimmed = title.trim();
  const suffix = sourceName?.trim();
  if (suffix && trimmed.toLowerCase().endsWith(` - ${suffix.toLowerCase()}`)) {
    return trimmed.slice(0, -(suffix.length + 3)).trim();
  }
  return trimmed;
}

export function googleNewsRssUrl(query: string): string {
  const params = new URLSearchParams({ q: query, hl: 'id', gl: 'ID', ceid: 'ID:id' });
  return `https://news.google.com/rss/search?${params.toString()}`;
}

export interface FeedFetchResult {
  ok: boolean;
  items: FeedItem[];
  error?: string;
}

export async function fetchGoogleNews(
  query: string,
  fetcher: TextFetcher,
  options: { refresh?: boolean } = {},
): Promise<FeedFetchResult> {
  const result = await fetcher(googleNewsRssUrl(query), { ttlMs: 15 * 60_000, timeoutMs: 12_000, refresh: options.refresh });
  if (!result.ok || !result.text) return { ok: false, items: [], error: result.error ?? 'Failed to fetch Google News RSS' };
  const items = parseFeed(result.text).map((item) => ({ ...item, title: cleanGoogleNewsTitle(item.title, item.sourceName) }));
  return { ok: true, items };
}

export async function fetchDirectFeed(
  url: string,
  fetcher: TextFetcher,
  options: { refresh?: boolean } = {},
): Promise<FeedFetchResult> {
  const result = await fetcher(url, { ttlMs: 15 * 60_000, timeoutMs: 10_000, refresh: options.refresh });
  if (!result.ok || !result.text) return { ok: false, items: [], error: result.error ?? 'Failed to fetch feed' };
  return { ok: true, items: parseFeed(result.text) };
}
