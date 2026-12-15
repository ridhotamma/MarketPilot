/** Research sources, signals, trends, and bundles. */

export type SourceCategory = 'food-review' | 'business-media' | 'official-data' | 'trends' | 'maps' | 'aggregator' | 'community';

export type SourceEngine =
  'direct-rss' | 'google-news' | 'google-news-rss' | 'trends-rss' | 'overpass' | 'reddit-json' | 'embedded' | 'reference';

export type SourceCredibility = 'official' | 'credible-media' | 'community' | 'platform';

export interface SourceDef {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  region: 'national' | 'bandung' | 'west-java' | 'indonesia' | 'global';
  credibility: SourceCredibility;
  description: string;
  engine: SourceEngine;
  feedUrl?: string;
  filterFeed?: boolean;
  googleNewsSite?: string;
  tags: string[];
  note?: string;
}

export type SignalType = 'news' | 'trend' | 'official' | 'poi' | 'manual' | 'review' | 'community';

export interface ResearchSignal {
  id: string;
  sourceId: string;
  sourceName: string;
  type: SignalType;
  title: string;
  snippet?: string;
  url?: string;
  publishedAt?: string;
  relevance: number;
  tags?: string[];
}

export interface TrendKeyword {
  keyword: string;
  approxTraffic?: string;
  matched: boolean;
}

export interface SourceStat {
  id: string;
  name: string;
  count: number;
  status: 'ok' | 'empty' | 'error' | 'skipped';
  note?: string;
}

export interface ResearchBundle {
  generatedAt: string;
  queryTerms: string[];
  signals: ResearchSignal[];
  trendKeywords: TrendKeyword[];
  sourceStats: SourceStat[];
  trendsStatus: 'ok' | 'error';
  poiStatus: 'live' | 'fallback';
  osmCounts?: Record<string, number>;
  momentum: {
    signalCount: number;
    recent30dCount: number;
    sourceCount: number;
    matchedTrendCount: number;
    score: number;
  };
  topKeywords: { word: string; count: number }[];
  notes: string[];
}

export interface ResearchSourceInfo {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  region: string;
  credibility: SourceCredibility;
  description: string;
  count: number;
  status: SourceStat['status'];
  note?: string;
}

/* -------------------------------------------------------------------------- */
