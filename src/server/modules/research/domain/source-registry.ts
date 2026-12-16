import type { SourceCategory, SourceDef } from '~/shared/types';

/**
 * Registry of free, public sources used for business and location research.
 * Only free RSS, Google News RSS, public pages, and open data are used — no paid APIs
 * or login-walled scraping.
 */
export const SOURCE_CATEGORY_LABELS: Record<SourceCategory, string> = {
  news: 'News & media',
  trends: 'Search trends',
  maps: 'Maps & place data',
  community: 'Community & manual signals',
  'official-data': 'Official & reference data',
  reference: 'Reference',
};

export const SOURCE_REGISTRY: SourceDef[] = [
  {
    id: 'google-news',
    name: 'Google News RSS',
    url: 'https://news.google.com',
    category: 'news',
    region: 'global',
    credibility: 'platform',
    description: 'Free RSS news search across the idea, business model, and location; the edition follows the brief region code.',
    engine: 'google-news-rss',
    tags: ['aggregator', 'news', 'free'],
    note: 'Public RSS for personal reading; use an official news API for large-scale commercial products.',
  },
  {
    id: 'google-trends',
    name: 'Google Trends',
    url: 'https://trends.google.com/trending',
    category: 'trends',
    region: 'global',
    credibility: 'platform',
    description: 'Daily trending searches and related news context for the brief region code via the free RSS feed.',
    engine: 'trends-rss',
    tags: ['search trends', 'hot topics', 'regional'],
  },
  {
    id: 'osm-overpass',
    name: 'OpenStreetMap (Nominatim + Overpass)',
    url: 'https://www.openstreetmap.org',
    category: 'maps',
    region: 'global',
    credibility: 'community',
    description: 'Free geocoding and local activity/transit POI counts around candidate areas to support location scoring.',
    engine: 'overpass',
    tags: ['maps', 'POIs', 'open data'],
    note: 'Data © OpenStreetMap contributors (ODbL). Public services can be busy; location scores fall back to a neutral baseline when data is unavailable.',
  },
  {
    id: 'reddit',
    name: 'Reddit (public JSON)',
    url: 'https://www.reddit.com',
    category: 'community',
    region: 'global',
    credibility: 'community',
    description:
      'Public discussions about the idea, business model, and small-business topics via Reddit’s public JSON endpoint (best effort).',
    engine: 'reddit-json',
    tags: ['community', 'discussion', 'social'],
    note: 'Reddit’s public endpoint often blocks server requests (403). When it fails the source is skipped without failing research. For TikTok, Instagram, X, or Google Maps findings, use the "add manual signal" option.',
  },
  {
    id: 'world-bank',
    name: 'World Bank Open Data',
    url: 'https://data.worldbank.org',
    category: 'official-data',
    region: 'global',
    credibility: 'official',
    description: 'Free global development and macro context indicators for manual reference and validation.',
    engine: 'reference',
    tags: ['official data', 'macro context', 'reference'],
    note: 'Reference only — not fetched automatically.',
  },
  {
    id: 'manual',
    name: 'Manual signals (links or free text)',
    url: '',
    category: 'community',
    region: 'global',
    credibility: 'community',
    description:
      'Paste an article link, review, social post, or field note. Public articles are read for title and summary with robots.txt respected.',
    engine: 'reference',
    tags: ['social media', 'observation', 'manual'],
    note: 'Automatic scraping of TikTok, Instagram, X, and Google Maps is not performed because it violates terms or requires login. Add findings manually.',
  },
];

export function getSourceDef(id: string): SourceDef | undefined {
  return SOURCE_REGISTRY.find((source) => source.id === id);
}
