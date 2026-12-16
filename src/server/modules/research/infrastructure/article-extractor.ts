import * as cheerio from 'cheerio';
import { truncate } from '~/shared/format';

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
