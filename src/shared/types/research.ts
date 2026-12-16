/** Research sources, signals, trends, and bundles. */
import type { LocationObservation } from '~/shared/types/location';

export type SourceCategory = 'news' | 'trends' | 'maps' | 'community' | 'official-data' | 'reference';

export type SourceEngine = 'google-news-rss' | 'trends-rss' | 'overpass' | 'reddit-json' | 'reference';

export type SourceCredibility = 'official' | 'credible-media' | 'community' | 'platform';

export interface SourceDef {
  id: string;
  name: string;
  url: string;
  category: SourceCategory;
  region: 'global' | 'regional';
  credibility: SourceCredibility;
  description: string;
  engine: SourceEngine;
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
  regionCode: string;
  signals: ResearchSignal[];
  trendKeywords: TrendKeyword[];
  sourceStats: SourceStat[];
  trendsStatus: 'ok' | 'error';
  locationObservations?: Record<string, LocationObservation>;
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
