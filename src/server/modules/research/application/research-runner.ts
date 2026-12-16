import type { IdeaBrief, LocationObservation, ResearchBundle, ResearchSignal, SourceStat, TrendKeyword } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';
import { clamp, parseDate, truncate } from '~/shared/format';
import { getCandidateAreas } from '~/shared/location';
import { scrapeArticle } from '~/server/modules/research/application/scrape-article';
import type { MetaRepository, TextFetcher } from '~/server/modules/research/application/ports';
import type { QueryProfile } from '~/server/modules/research/domain/query-profile';
import { buildQueryProfile, tokenize } from '~/server/modules/research/domain/query-profile';
import { evaluateNewsRelevance, relevanceScore } from '~/server/modules/research/domain/relevance';
import { SOURCE_REGISTRY } from '~/server/modules/research/domain/source-registry';
import type { FeedItem } from '~/server/modules/research/infrastructure/rss';
import { fetchGoogleNews } from '~/server/modules/research/infrastructure/rss';
import { fetchGoogleTrends } from '~/server/modules/research/infrastructure/trends';
import { observeArea } from '~/server/modules/research/infrastructure/overpass';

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
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 90);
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
    sourceId: 'google-news',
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
  const query = profile.ideaCore || profile.templateLabel;
  const subreddits = ['smallbusiness', 'entrepreneur'];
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
      if (!result.ok || !result.text) {
        return { signals: [] as DraftSignal[], ok: false, error: result.error ?? 'request failed' };
      }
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
  fetcher: TextFetcher;
  overpassState: MetaRepository;
}

export interface ResearchOptions {
  refresh?: boolean;
  offline?: boolean;
}

export async function runResearch(
  brief: IdeaBrief,
  template: BusinessTemplate,
  runtime: ResearchRuntime,
  options: ResearchOptions = {},
): Promise<ResearchBundle> {
  const offline = options.offline ?? false;
  const refresh = Boolean(options.refresh);
  const profile = buildQueryProfile(brief, template);
  const drafts: DraftSignal[] = [];
  const notes: string[] = [];
  const statusMap = new Map<string, SourceStatusEntry>();
  const trendKeywords: TrendKeyword[] = [];
  const seenTitles = new Set<string>();
  let locationObservations: Record<string, LocationObservation> | undefined;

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
    notes.push(
      'Offline mode is active: network research (Google News, Google Trends, OpenStreetMap, Reddit) was skipped. Turn off offline mode for live data.',
    );
  } else {
    const candidates = getCandidateAreas(brief);
    const googlePromise = Promise.all(
      profile.queries.map(async (query) => {
        const result = await fetchGoogleNews(query, runtime.fetcher, { refresh, regionCode: brief.regionCode });
        if (!result.ok) return { query, ok: false as const, drafts: [] as DraftSignal[], error: result.error };
        const relevant = result.items
          .map((item) => googleNewsItemToDraft(item, profile))
          .filter((draft): draft is DraftSignal => draft !== null)
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);
        return { query, ok: true as const, drafts: relevant };
      }),
    );

    const locationPromise = Promise.all(
      candidates.map(async (area) => ({
        area,
        observation: await observeArea(area, brief.location, runtime.fetcher, runtime.overpassState, { refresh }),
      })),
    );

    const [googleResults, trendsResult, redditResult, observationEntries] = await Promise.all([
      googlePromise,
      fetchGoogleTrends(brief.regionCode, runtime.fetcher, { refresh }),
      fetchRedditSignals(profile, runtime.fetcher, { refresh }),
      locationPromise,
    ]);

    // Google News queries (aggregated into one source entry)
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
    statusMap.set('google-news', {
      count: googleAdded,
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
            sourceName: `Google Trends (${brief.regionCode})`,
            type: 'trend',
            title: `Google Trend: ${trend.keyword}`,
            snippet:
              [trend.approxTraffic ? `≈ ${trend.approxTraffic} searches` : '', trend.newsTitle ?? '']
                .filter(Boolean)
                .join(' · ') || undefined,
            url: trend.newsUrl || trend.link || `https://trends.google.com/trending?geo=${brief.regionCode}`,
            ...(trend.publishedAt ? { publishedAt: trend.publishedAt } : {}),
            relevance: Math.max(0.6, relevance),
          }),
        );
      });
      statusMap.set('google-trends', {
        count: matched,
        status: matched > 0 ? 'ok' : 'empty',
        ...(matched === 0
          ? { note: 'No trending topic today matched the idea directly; general trends are still recorded.' }
          : {}),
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

    // OpenStreetMap geocoding + Overpass observations per candidate area
    locationObservations = Object.fromEntries(observationEntries.map((entry) => [entry.area, entry.observation]));
    const liveEntries = observationEntries.filter((entry) => entry.observation.source === 'osm');
    if (liveEntries.length > 0) {
      statusMap.set('osm-overpass', {
        count: liveEntries.length,
        status: 'ok',
        note: `${liveEntries.length} of ${observationEntries.length} candidate area${observationEntries.length === 1 ? '' : 's'} observed via OpenStreetMap (Nominatim geocoding + Overpass POIs; ODbL).`,
      });
    } else {
      const firstNote = observationEntries.find((entry) => entry.observation.note)?.observation.note;
      statusMap.set('osm-overpass', {
        count: 0,
        status: 'error',
        note: firstNote ?? 'OpenStreetMap observations unavailable; using neutral baseline.',
      });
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

  // Registered sources without a fetch attempt get explicit statuses.
  for (const source of SOURCE_REGISTRY) {
    if (statusMap.has(source.id)) continue;
    if (source.engine === 'reference') {
      statusMap.set(source.id, { count: 0, status: 'ok', note: source.note ?? 'Reference only — not fetched automatically.' });
    } else if (offline) {
      statusMap.set(source.id, { count: 0, status: 'skipped', note: 'Offline mode: network source not fetched.' });
    } else {
      statusMap.set(source.id, { count: 0, status: 'skipped', note: source.note ?? 'Not fetched.' });
    }
  }

  const sourceStats: SourceStat[] = SOURCE_REGISTRY.map((source) => {
    const stat = statusMap.get(source.id) ?? { count: 0, status: 'skipped' as const };
    const count =
      source.id === 'manual' || source.engine === 'reference' ? stat.count : (countBySource.get(source.id) ?? stat.count);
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
        : 'No matching news signals were found; the analysis relies on location observations, business-model benchmarks, and model knowledge.',
    );
    const liveAreas = locationObservations
      ? Object.values(locationObservations).filter((observation) => observation.source === 'osm').length
      : 0;
    const totalAreas = locationObservations ? Object.keys(locationObservations).length : 0;
    notes.push(
      liveAreas > 0
        ? `OpenStreetMap observations are available for ${liveAreas} of ${totalAreas} candidate area${totalAreas === 1 ? '' : 's'}.`
        : 'OpenStreetMap observations were unavailable; location scores use a neutral baseline.',
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    queryTerms: profile.queries,
    regionCode: brief.regionCode,
    signals,
    trendKeywords: trendKeywordsFinal,
    sourceStats,
    trendsStatus:
      statusMap.get('google-trends')?.status === 'ok' || statusMap.get('google-trends')?.status === 'empty' ? 'ok' : 'error',
    ...(locationObservations ? { locationObservations } : {}),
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
