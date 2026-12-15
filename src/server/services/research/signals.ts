import type {
  IdeaBrief,
  ResearchBundle,
  ResearchSignal,
  SourceStat,
  TrendKeyword,
} from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';
import { clamp, formatNumber, parseDate, truncate } from '~/shared/format';
import { SOURCE_REGISTRY, mapSourceNameToId } from '~/shared/research/sources';
import { assignPoisToDistricts } from '~/shared/location';
import type { Db } from '~/server/db';
import type { TextFetcher } from '~/server/services/research/http-client';
import { fetchDirectFeed, fetchGoogleNews, type FeedItem } from '~/server/services/research/rss';
import { fetchGoogleTrends } from '~/server/services/research/trends';
import { fetchOsmFoodPois } from '~/server/services/research/overpass';
import { scrapeArticle } from '~/server/services/research/scrape';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'into', 'that', 'this', 'your', 'you', 'our', 'are', 'was', 'were',
  'will', 'can', 'how', 'what', 'where', 'when', 'who', 'why', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'by', 'or', 'is',
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'atau', 'pada', 'dalam', 'akan', 'ini', 'itu', 'sebagai',
  'agar', 'bisa', 'juga', 'saya', 'mau', 'ingin', 'jual', 'jualan', 'menjual', 'berjualan', 'usaha', 'bisnis', 'ide',
  'buat', 'bikin', 'membuat', 'produk', 'kota', 'kabupaten', 'kecamatan', 'bandung', 'cimahi', 'bogor', 'depok',
  'bekasi', 'jakarta', 'jabar', 'jawa', 'barat', 'indonesia', 'dekat', 'sekitar', 'kawasan', 'tempat', 'strategis',
  'modal', 'kecil', 'rumahan', 'serta', 'oleh', 'para', 'lebih', 'sangat', 'sudah', 'belum', 'masih', 'harus', 'dapat',
  'banyak', 'sedikit', 'city', 'sell', 'selling', 'business', 'small', 'local', 'area', 'around', 'best', 'new', 'good',
]);

const CITY_ALIASES = ['bandung', 'west java', 'jabar'];
const GOOGLE_NEWS_FALLBACK_ID = 'google-news';

const NOISE_PATTERN =
  /(dibunuh|pembunuhan|tewas|ditangkap|pelaku|tersangka|polisi|kecelakaan|narkoba|pencurian|perampokan|mayat|divonis|penjara|penganiayaan|bunuh diri|korban jiwa|pemerkosaan|sidang|pembacokan|pengeroyokan|kebakaran|terbakar|ledakan|terluka|luka bakar|link video|link nonton|video asli|murder|killed|arrested|police|accident|fire|burned|explosion|injury|robbery|drugs)/i;

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !/^\d+$/.test(token) && !STOPWORDS.has(token));
}

export interface QueryProfile {
  ideaTokens: string[];
  ideaCore: string;
  cityShort: string;
  weights: Map<string, number>;
  categoryLabel: string;
  queries: string[];
  cityTerms: string[];
}

export function buildQueryProfile(brief: IdeaBrief, category: CategoryTemplate): QueryProfile {
  const weights = new Map<string, number>();
  const setWeight = (token: string, weight: number) => weights.set(token, Math.max(weights.get(token) ?? 0, weight));

  for (const keyword of category.keywords) {
    const phrase = keyword.toLowerCase().trim();
    if (phrase.includes(' ')) setWeight(phrase, 2.4);
    for (const token of tokenize(phrase)) setWeight(token, 1.8);
  }
  for (const synonym of category.synonyms) {
    const phrase = synonym.toLowerCase().trim();
    if (phrase.includes(' ')) setWeight(phrase, 1.1);
    for (const token of tokenize(phrase)) setWeight(token, 0.9);
  }

  const ideaTokens = [...new Set(tokenize(brief.idea))];
  for (const token of ideaTokens) setWeight(token, 3);

  const cityShort = brief.city.replace(/\b(city|kota|kabupaten|kab\.?)\b/gi, '').trim() || 'Bandung';
  const ideaCore = ideaTokens.slice(0, 2).join(' ');
  const isGeneral = category.id === 'general';
  const categoryLabel = isGeneral ? 'food business' : category.shortLabel.toLowerCase();

  const rawQueries = [
    `${ideaCore || categoryLabel} ${cityShort}`,
    `${categoryLabel} ${cityShort} food scene`,
    `${categoryLabel} business SMEs trends`,
    `${categoryLabel} trends Indonesia`,
  ];
  const queries: string[] = [];
  const seen = new Set<string>();
  for (const query of rawQueries) {
    const cleaned = query.replace(/\s+/g, ' ').trim();
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      queries.push(cleaned);
    }
  }

  return { ideaTokens, ideaCore, cityShort, weights, categoryLabel, queries, cityTerms: CITY_ALIASES };
}

/** 0..1 relevance of a text to the idea/category profile. */
export function relevanceScore(text: string, profile: QueryProfile): number {
  const lower = ` ${text.toLowerCase()} `;
  let raw = 0;
  for (const [token, weight] of profile.weights) {
    if (lower.includes(token)) raw += weight;
  }
  if (profile.ideaCore.includes(' ') && lower.includes(profile.ideaCore)) raw += 2;
  const ideaTotal = profile.ideaTokens.length * 3;
  const categoryTotal = [...profile.weights.values()].reduce((sum, weight) => sum + weight, 0);
  const denominator = clamp(ideaTotal || categoryTotal, 4, 10);
  return clamp(raw / denominator, 0, 1);
}

/**
 * News-specific relevance: requires at least one strong keyword in the TITLE
 * (not just the snippet), demotes snippet-only matches, and drops crime/accident
 * stories that merely mention a food word.
 */
export function evaluateNewsRelevance(
  title: string,
  snippet: string | undefined,
  profile: QueryProfile,
): { relevance: number; accepted: boolean } {
  if (NOISE_PATTERN.test(title) || NOISE_PATTERN.test(snippet ?? '')) return { relevance: 0, accepted: false };
  const titleText = ` ${title.toLowerCase()} `;
  const snippetText = ` ${(snippet ?? '').toLowerCase()} `;
  const hasStrongWeights = [...profile.weights.values()].some((weight) => weight >= 1.8);
  let titleRaw = 0;
  let snippetRaw = 0;
  let strongInTitle = false;
  for (const [token, weight] of profile.weights) {
    if (titleText.includes(token)) {
      titleRaw += weight;
      if (weight >= 1.8 || !hasStrongWeights) strongInTitle = true;
    }
    if (snippetText.includes(token)) snippetRaw += weight;
  }
  if (profile.ideaCore.includes(' ') && titleText.includes(profile.ideaCore)) {
    titleRaw += 2;
    strongInTitle = true;
  }
  const ideaTotal = profile.ideaTokens.length * 3;
  const categoryTotal = [...profile.weights.values()].reduce((sum, weight) => sum + weight, 0);
  const denominator = clamp(ideaTotal || categoryTotal, 4, 10);
  const relevance = clamp((titleRaw + 0.3 * snippetRaw) / denominator, 0, 1);
  return { relevance, accepted: strongInTitle && titleRaw > 0 && relevance >= 0.2 };
}

function recencyBoost(iso?: string): number {
  const date = parseDate(iso);
  if (!date) return 0.4;
  const days = (Date.now() - date.getTime()) / 86_400_000;
  if (days <= 7) return 3;
  if (days <= 30) return 2;
  if (days <= 90) return 1;
  return 0;
}

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 90);
}

interface DraftSignal {
  sourceId: string;
  sourceName: string;
  type: ResearchSignal['type'];
  title: string;
  snippet?: string;
  url?: string;
  publishedAt?: string;
  relevance: number;
  score: number;
}

function toDraft(signal: Omit<DraftSignal, 'score'>): DraftSignal {
  return {
    ...signal,
    relevance: Math.round(clamp(signal.relevance, 0, 1) * 100) / 100,
    score: signal.relevance * 10 + recencyBoost(signal.publishedAt) + (signal.type === 'manual' ? 4 : 0),
  };
}

interface SourceStatusEntry {
  count: number;
  status: SourceStat['status'];
  note?: string;
}

function googleNewsItemToDraft(item: FeedItem, profile: QueryProfile): DraftSignal | null {
  const { relevance, accepted } = evaluateNewsRelevance(item.title, item.summary, profile);
  if (!accepted) return null;
  const sourceName = item.sourceName?.trim() || 'Google News';
  return toDraft({
    sourceId: mapSourceNameToId(item.sourceName),
    sourceName,
    type: 'news',
    title: item.title,
    ...(item.summary ? { snippet: truncate(item.summary, 240) } : {}),
    ...(item.link ? { url: item.link } : {}),
    ...(item.publishedAt ? { publishedAt: item.publishedAt } : {}),
    relevance,
  });
}

async function fetchRedditSignals(
  profile: QueryProfile,
  fetcher: TextFetcher,
  options: { refresh?: boolean },
): Promise<{ signals: DraftSignal[]; ok: boolean; error?: string }> {
  const query = profile.ideaCore || profile.categoryLabel;
  const subreddits = ['indonesia', 'bandung'];
  const perSubreddit = await Promise.all(
    subreddits.map(async (subreddit) => {
      const url = `https://www.reddit.com/r/${subreddit}/search.json?q=${encodeURIComponent(query)}&restrict_sr=1&sort=top&t=year&limit=8`;
      const result = await fetcher(url, {
        ttlMs: 30 * 60_000,
        timeoutMs: 6_000,
        refresh: options.refresh,
        headers: { accept: 'application/json' },
        cacheIf: (text) => {
          try {
            return Array.isArray((JSON.parse(text) as { data?: { children?: unknown[] } })?.data?.children);
          } catch {
            return false;
          }
        },
      });
      if (!result.ok || !result.text) return { signals: [] as DraftSignal[], ok: false, error: result.error ?? 'request failed' };
      try {
        const json = JSON.parse(result.text) as { data?: { children?: { data?: Record<string, any> }[] } };
        const drafts: DraftSignal[] = [];
        for (const child of json.data?.children ?? []) {
          const item = child?.data;
          if (!item || typeof item.title !== 'string' || item.stickied) continue;
          const created = typeof item.created_utc === 'number' ? new Date(item.created_utc * 1000).toISOString() : undefined;
          const snippet =
            typeof item.selftext === 'string' && item.selftext.trim()
              ? truncate(String(item.selftext).replace(/\s+/g, ' '), 240)
              : undefined;
          const { relevance, accepted } = evaluateNewsRelevance(item.title, snippet, profile);
          if (!accepted) continue;
          drafts.push(
            toDraft({
              sourceId: 'reddit',
              sourceName: `r/${subreddit} · Reddit`,
              type: 'community',
              title: item.title,
              ...(snippet ? { snippet } : {}),
              ...(typeof item.permalink === 'string' ? { url: `https://www.reddit.com${item.permalink}` } : {}),
              ...(created ? { publishedAt: created } : {}),
              relevance,
            }),
          );
        }
        return { signals: drafts, ok: true };
      } catch (error) {
        return { signals: [] as DraftSignal[], ok: false, error: error instanceof Error ? error.message : 'parse error' };
      }
    }),
  );
  const ok = perSubreddit.some((result) => result.ok);
  return {
    signals: perSubreddit.flatMap((result) => result.signals),
    ok,
    ...(ok ? {} : { error: perSubreddit.find((result) => result.error)?.error ?? 'Public access denied' }),
  };
}

export interface ResearchRuntime {
  db: Db;
  fetcher: TextFetcher;
}

export interface ResearchOptions {
  refresh?: boolean;
  offline?: boolean;
}

export async function runResearch(
  brief: IdeaBrief,
  category: CategoryTemplate,
  runtime: ResearchRuntime,
  options: ResearchOptions = {},
): Promise<ResearchBundle> {
  const offline = options.offline ?? false;
  const refresh = Boolean(options.refresh);
  const profile = buildQueryProfile(brief, category);
  const drafts: DraftSignal[] = [];
  const notes: string[] = [];
  const statusMap = new Map<string, SourceStatusEntry>();
  const trendKeywords: TrendKeyword[] = [];
  const seenTitles = new Set<string>();
  let osmCountsFinal: Record<string, number> | undefined;

  const addDraft = (draft: DraftSignal): boolean => {
    const key = normalizeTitle(draft.title);
    if (!key || seenTitles.has(key)) return false;
    seenTitles.add(key);
    drafts.push(draft);
    return true;
  };

  /* ------------------------------ Manual signals ------------------------- */
  const manualInputs = (brief.manualSignals ?? [])
    .slice(0, 3)
    .filter((item) => (item.url ?? '').trim() || (item.text ?? '').trim() || (item.title ?? '').trim());
  let manualCount = 0;
  for (const manual of manualInputs) {
    const url = manual.url?.trim();
    let title = manual.title?.trim() || '';
    let snippet = manual.text?.trim() || '';
    let sourceName = 'Manual signal';
    let publishedAt: string | undefined;
    if (url) {
      if (offline) {
        title = title || url;
        if (!snippet) snippet = 'Manual link (offline mode — article not fetched).';
      } else {
        const scraped = await scrapeArticle(url, runtime.fetcher, { refresh });
        if (scraped.ok) {
          title = title || scraped.article.title;
          sourceName = scraped.article.siteName;
          if (!snippet) snippet = scraped.article.description || scraped.article.content.slice(0, 260);
          publishedAt = scraped.article.publishedAt;
        } else {
          title = title || url;
          if (!snippet) snippet = `Manual link (${scraped.error}).`;
        }
      }
    }
    if (!title && snippet) title = truncate(snippet, 80);
    if (!title) continue;
    const relevance = Math.max(relevanceScore(`${title} ${snippet}`, profile), 0.55);
    if (
      addDraft(
        toDraft({
          sourceId: 'manual',
          sourceName,
          type: 'manual',
          title,
          ...(snippet ? { snippet: truncate(snippet, 300) } : {}),
          ...(url ? { url } : {}),
          ...(publishedAt ? { publishedAt } : {}),
          relevance,
        }),
      )
    ) {
      manualCount++;
    }
  }
  statusMap.set('manual', {
    count: manualCount,
    status: manualCount > 0 ? 'ok' : 'skipped',
    ...(manualInputs.length === 0 ? { note: 'No manual signals were added.' } : {}),
  });

  if (offline) {
    notes.push('Offline mode is active: network research (RSS, Google News, Trends, OSM, Reddit) was skipped. Turn off offline mode for live data.');
  } else {
    const directSources = SOURCE_REGISTRY.filter((source) => source.engine === 'direct-rss' && source.feedUrl);
    const googleNewsSources = SOURCE_REGISTRY.filter((source) => source.engine === 'google-news');

    const directPromise = Promise.all(
      directSources.map(async (source) => {
        const result = await fetchDirectFeed(source.feedUrl!, runtime.fetcher, { refresh });
        if (!result.ok) return { source, ok: false as const, drafts: [] as DraftSignal[], error: result.error };
        const relevant = result.items
          .map((item) => {
            const { relevance, accepted } = evaluateNewsRelevance(item.title, item.summary, profile);
            if (!accepted) return null;
            return toDraft({
              sourceId: source.id,
              sourceName: source.name,
              type: 'news',
              title: item.title,
              ...(item.summary ? { snippet: truncate(item.summary, 220) } : {}),
              ...(item.link ? { url: item.link } : {}),
              ...(item.publishedAt ? { publishedAt: item.publishedAt } : {}),
              relevance,
            });
          })
          .filter((draft): draft is DraftSignal => draft !== null)
          .sort((a, b) => b.score - a.score)
          .slice(0, 5);
        return { source, ok: true as const, drafts: relevant };
      }),
    );

    const googlePromise = Promise.all(
      profile.queries.map(async (query) => {
        const result = await fetchGoogleNews(query, runtime.fetcher, { refresh });
        if (!result.ok) return { query, ok: false as const, drafts: [] as DraftSignal[], error: result.error };
        const relevant = result.items
          .map((item) => googleNewsItemToDraft(item, profile))
          .filter((draft): draft is DraftSignal => draft !== null)
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);
        return { query, ok: true as const, drafts: relevant };
      }),
    );

    const [directResults, googleResults, trendsResult, osmResult, redditResult] = await Promise.all([
      directPromise,
      googlePromise,
      fetchGoogleTrends('ID', runtime.fetcher, { refresh }),
      fetchOsmFoodPois(runtime.fetcher, runtime.db, { refresh, offline: false }),
      fetchRedditSignals(profile, runtime.fetcher, { refresh }),
    ]);

    // Direct RSS feeds
    for (const result of directResults) {
      if (!result.ok) {
        statusMap.set(result.source.id, { count: 0, status: 'error', note: result.error });
        continue;
      }
      let added = 0;
      for (const draft of result.drafts) if (addDraft(draft)) added++;
      statusMap.set(result.source.id, {
        count: added,
        status: added > 0 ? 'ok' : 'empty',
        ...(added === 0 ? { note: 'No articles matched this idea right now.' } : {}),
      });
    }

    // Google News queries (aggregated)
    let googleOkCount = 0;
    let googleAdded = 0;
    let googleError: string | undefined;
    for (const result of googleResults) {
      if (!result.ok) {
        googleError = result.error;
        continue;
      }
      googleOkCount++;
      for (const draft of result.drafts) if (addDraft(draft)) googleAdded++;
    }
    statusMap.set(GOOGLE_NEWS_FALLBACK_ID, {
      count: 0,
      status: googleOkCount === 0 ? 'error' : googleAdded > 0 ? 'ok' : 'empty',
      ...(googleOkCount === 0 && googleError ? { note: googleError } : {}),
    });

    // Google Trends
    if (trendsResult.ok) {
      let matched = 0;
      trendsResult.items.slice(0, 25).forEach((trend) => {
        const relevance = relevanceScore(`${trend.keyword} ${trend.newsTitle ?? ''}`, profile);
        const matchedFlag = relevance >= 0.25 || profile.ideaTokens.some((token) => trend.keyword.toLowerCase().includes(token));
        trendKeywords.push({
          keyword: trend.keyword,
          ...(trend.approxTraffic ? { approxTraffic: trend.approxTraffic } : {}),
          matched: matchedFlag,
        });
        if (!matchedFlag) return;
        matched++;
        addDraft(
          toDraft({
            sourceId: 'google-trends',
            sourceName: 'Google Trends Indonesia',
            type: 'trend',
            title: `Google Trend: ${trend.keyword}`,
            snippet: [trend.approxTraffic ? `≈ ${trend.approxTraffic} searches` : '', trend.newsTitle ?? ''].filter(Boolean).join(' · ') || undefined,
            url: trend.newsUrl || trend.link || 'https://trends.google.com/trending?geo=ID',
            ...(trend.publishedAt ? { publishedAt: trend.publishedAt } : {}),
            relevance: Math.max(0.6, relevance),
          }),
        );
      });
      statusMap.set('google-trends', {
        count: matched,
        status: matched > 0 ? 'ok' : 'empty',
        ...(matched === 0 ? { note: 'No trending topic today matched the idea directly; general trends are still recorded.' } : {}),
      });
    } else {
      statusMap.set('google-trends', { count: 0, status: 'error', note: trendsResult.error });
    }

    // Reddit (best effort)
    if (redditResult.ok) {
      let added = 0;
      for (const draft of redditResult.signals) if (addDraft(draft)) added++;
      statusMap.set('reddit', {
        count: added,
        status: added > 0 ? 'ok' : 'empty',
        ...(added === 0 ? { note: 'No relevant discussions found.' } : {}),
      });
    } else {
      statusMap.set('reddit', {
        count: 0,
        status: 'error',
        note: 'Reddit’s public endpoint is unavailable (usually 403). You can still add social findings as manual signals.',
      });
    }

    // OpenStreetMap via Overpass
    if (osmResult.ok) {
      const counts = assignPoisToDistricts(osmResult.points);
      const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
      if (total >= 30) {
        osmCountsFinal = counts;
        statusMap.set('osm-overpass', {
          count: 0,
          status: 'ok',
          note: `${formatNumber(total)} food & drink POIs mapped to 30 districts (OpenStreetMap, ODbL).`,
        });
      } else {
        statusMap.set('osm-overpass', { count: 0, status: 'error', note: 'Too few POIs received; using baseline.' });
      }
    } else {
      statusMap.set('osm-overpass', { count: 0, status: 'error', note: osmResult.error ?? 'Overpass unavailable' });
    }

    for (const source of googleNewsSources) {
      if (!statusMap.has(source.id)) statusMap.set(source.id, { count: 0, status: 'empty' });
    }
  }

  /* ------------------------------ Finalize signals ------------------------ */
  const freshCutoff = Date.now() - 900 * 86_400_000;
  const freshDrafts = drafts.filter((draft) => !draft.publishedAt || new Date(draft.publishedAt).getTime() >= freshCutoff);
  const pool = freshDrafts.length >= 12 ? freshDrafts : drafts;
  const sorted = pool.sort((a, b) => b.score - a.score || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  const signals: ResearchSignal[] = sorted.slice(0, 40).map((draft, index) => ({
    id: `s${index + 1}`,
    sourceId: draft.sourceId,
    sourceName: draft.sourceName,
    type: draft.type,
    title: draft.title,
    ...(draft.snippet ? { snippet: draft.snippet } : {}),
    ...(draft.url ? { url: draft.url } : {}),
    ...(draft.publishedAt ? { publishedAt: draft.publishedAt } : {}),
    relevance: draft.relevance,
  }));

  const countBySource = new Map<string, number>();
  for (const signal of signals) countBySource.set(signal.sourceId, (countBySource.get(signal.sourceId) ?? 0) + 1);

  // Finalize Google News-only outlets from mapped signals.
  for (const source of SOURCE_REGISTRY) {
    if (source.engine !== 'google-news') continue;
    const count = countBySource.get(source.id) ?? 0;
    if (offline) {
      statusMap.set(source.id, { count: 0, status: 'skipped', note: 'Offline mode.' });
    } else if (count > 0) {
      statusMap.set(source.id, { count, status: 'ok' });
    } else {
      const previous = statusMap.get(source.id);
      statusMap.set(source.id, {
        count: 0,
        status: previous?.status === 'error' ? 'error' : 'empty',
        note: previous?.note ?? 'No relevant articles in the current Google News results.',
      });
    }
  }

  // Registered sources without a fetch attempt get explicit statuses.
  for (const source of SOURCE_REGISTRY) {
    if (statusMap.has(source.id)) continue;
    if (source.engine === 'embedded') {
      statusMap.set(source.id, { count: 0, status: 'ok', note: source.note ?? 'Embedded dataset.' });
    } else if (offline) {
      statusMap.set(source.id, { count: 0, status: 'skipped', note: 'Offline mode: network source not fetched.' });
    } else {
      statusMap.set(source.id, { count: 0, status: 'skipped', note: source.note ?? 'Manual reference.' });
    }
  }

  const sourceStats: SourceStat[] = SOURCE_REGISTRY.map((source) => {
    const stat = statusMap.get(source.id) ?? { count: 0, status: 'skipped' as const };
    const count = source.engine === 'embedded' ? 0 : (countBySource.get(source.id) ?? stat.count);
    if (count > 0 && stat.status !== 'ok') return { id: source.id, name: source.name, count, status: 'ok' as const };
    return { id: source.id, name: source.name, count, status: stat.status, ...(stat.note ? { note: stat.note } : {}) };
  });

  const matchedTrends = trendKeywords.filter((trend) => trend.matched);
  const generalTrends = trendKeywords.filter((trend) => !trend.matched).slice(0, 12);
  const trendKeywordsFinal = [...matchedTrends, ...generalTrends].slice(0, 25);

  const wordCounts = new Map<string, number>();
  for (const signal of signals) {
    for (const word of tokenize(`${signal.title} ${signal.snippet ?? ''}`)) {
      wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
    }
  }
  const topKeywords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  const recent30dCount = signals.filter((signal) => {
    const date = parseDate(signal.publishedAt);
    return date ? Date.now() - date.getTime() <= 30 * 86_400_000 : false;
  }).length;
  const sourceCount = new Set(signals.map((signal) => signal.sourceName)).size;
  const highRelevance = signals.filter((signal) => signal.relevance >= 0.6).length;
  const matchedTrendCount = matchedTrends.length;
  const momentumScore = clamp(
    Math.round(
      25 +
        Math.min(25, recent30dCount * 2.2) +
        Math.min(20, sourceCount * 2.2) +
        Math.min(18, matchedTrendCount * 6) +
        Math.min(12, highRelevance * 2),
    ),
    0,
    100,
  );

  if (!offline) {
    notes.push(
      signals.length > 0
        ? `${signals.length} relevant signals were collected from ${sourceCount} sources (${recent30dCount} published in the last 30 days).`
        : 'No matching news signals were found; the analysis relies on district data, category benchmarks, and model knowledge.',
    );
    notes.push(
      osmCountsFinal
        ? statusMap.get('osm-overpass')?.note ?? 'OpenStreetMap POI data is available.'
        : 'OpenStreetMap POI data is unavailable; location scores use the editorial baseline.',
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    queryTerms: profile.queries,
    signals,
    trendKeywords: trendKeywordsFinal,
    sourceStats,
    trendsStatus: statusMap.get('google-trends')?.status === 'ok' || statusMap.get('google-trends')?.status === 'empty' ? 'ok' : 'error',
    poiStatus: osmCountsFinal ? 'live' : 'fallback',
    ...(osmCountsFinal ? { osmCounts: osmCountsFinal } : {}),
    momentum: {
      signalCount: signals.length,
      recent30dCount,
      sourceCount,
      matchedTrendCount,
      score: momentumScore,
    },
    topKeywords,
    notes,
  };
}
