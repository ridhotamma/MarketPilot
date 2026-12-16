import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { closeDatabase, openDatabase } from '~/server/kernel/database';
import {
  SOURCE_REGISTRY,
  DrizzleCacheRepository,
  DrizzleMetaRepository,
  assertSafeUrl,
  buildOverpassQuery,
  buildQueryProfile,
  cleanGoogleNewsTitle,
  createCachedTextFetcher,
  evaluateNewsRelevance,
  extractArticleFromHtml,
  fetchOverpassCounts,
  geocodeArea,
  googleNewsRssUrl,
  isAllowedByRobots,
  normalizeRegionCode,
  observeArea,
  parseFeed,
  parseOverpassCounts,
  parseTrendsRss,
  NOMINATIM_USER_AGENT,
  OVERPASS_USER_AGENT,
  relevanceScore,
  runResearch,
  scrapeArticle,
  stripHtml,
  tokenize,
  type FetchTextResult,
  type TextFetcher,
} from '~/server/modules/research';
import { getTemplate } from '~/shared/data/templates';
import type { IdeaBrief } from '~/shared/types';

const RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Sample Feed</title>
  <item>
    <title>Neighborhood bike repair demand grows in Portland</title>
    <link>https://example.com/bike-repair</link>
    <description><![CDATA[<p>Same-day <b>bike repair</b> services are expanding across the city.</p>]]></description>
    <pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate>
    <source url="https://example.com">Sample Media</source>
  </item>
  <item>
    <title>Item without a date</title>
    <link>https://example.com/b</link>
    <description>Second summary</description>
  </item>
</channel></rss>`;

const ATOM_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Sample Atom</title>
  <entry>
    <title>Small business software trends</title>
    <link rel="alternate" href="https://example.org/software" />
    <summary type="html">&lt;p&gt;A look at &lt;em&gt;software&lt;/em&gt; trends.&lt;/p&gt;</summary>
    <published>2026-12-10T08:00:00Z</published>
    <author><name>Editorial</name></author>
  </entry>
</feed>`;

const TRENDS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0">
<channel><title>Daily Search Trends</title>
<item>
  <title>bike repair</title>
  <ht:approx_traffic>5000+</ht:approx_traffic>
  <pubDate>Tue, 15 Dec 2026 01:00:00 GMT</pubDate>
  <link>https://trends.google.com/trends/trendingsearches/daily?geo=US</link>
  <ht:news_item>
    <ht:news_item_title>Bike Repair Demand Keeps Growing</ht:news_item_title>
    <ht:news_item_url>https://news.example/bike</ht:news_item_url>
    <ht:news_item_source>Sample Media</ht:news_item_source>
  </ht:news_item>
</item>
<item><title>football league</title><ht:approx_traffic>20000+</ht:approx_traffic></item>
</channel></rss>`;

const HTML_FIXTURE = `<!doctype html><html><head>
<title>Page title</title>
<meta property="og:title" content="Review: Neighborhood Bike Repair" />
<meta property="og:site_name" content="Local Paper" />
<meta name="description" content="A short review of a bike repair shop in Portland." />
<meta property="article:published_time" content="2026-12-13T09:00:00Z" />
</head><body>
<nav>Navigation ignored</nav>
<article>
  <h1>Review: Neighborhood Bike Repair</h1>
  <p>This small shop is known for same-day bike repair and friendly service for commuters.</p>
  <p>Prices start around thirty dollars for a basic tune-up with a quick turnaround.</p>
  <script>alert('xss')</script>
</article>
<footer>Footer info</footer>
</body></html>`;

const BRIEF: IdeaBrief = {
  idea: 'Open a neighborhood bike repair shop with same-day service',
  categoryId: 'local-services',
  location: 'Portland, Oregon',
  regionCode: 'US',
  budget: 10_000,
  channels: ['in-person', 'online'],
  areas: ['Downtown Portland', 'Alberta Arts District'],
};

describe('RSS and Google News parsing', () => {
  test('parses RSS items with cleaned HTML, source, and ISO date', () => {
    const items = parseFeed(RSS_FIXTURE);
    expect(items).toHaveLength(2);
    expect(items[0]!.title).toBe('Neighborhood bike repair demand grows in Portland');
    expect(items[0]!.link).toBe('https://example.com/bike-repair');
    expect(items[0]!.summary).toBe('Same-day bike repair services are expanding across the city.');
    expect(items[0]!.sourceName).toBe('Sample Media');
    expect(items[0]!.publishedAt).toBe('2026-12-14T10:00:00.000Z');
    expect(items[1]!.publishedAt).toBeUndefined();
  });

  test('parses Atom entries', () => {
    const items = parseFeed(ATOM_FIXTURE);
    expect(items).toHaveLength(1);
    expect(items[0]!.title).toBe('Small business software trends');
    expect(items[0]!.link).toBe('https://example.org/software');
    expect(items[0]!.summary).toBe('A look at software trends.');
    expect(items[0]!.publishedAt).toBe('2026-12-10T08:00:00.000Z');
  });

  test('rejects non-feed payloads and strips HTML safely', () => {
    expect(parseFeed('<html><body>Not a feed</body></html>')).toEqual([]);
    expect(parseFeed('')).toEqual([]);
    expect(stripHtml('<p>Hello <b>world</b> &amp; universe</p>')).toBe('Hello world & universe');
    expect(cleanGoogleNewsTitle('Headline - Local Paper', 'Local Paper')).toBe('Headline');
    expect(cleanGoogleNewsTitle('Headline - Other Media', 'Local Paper')).toBe('Headline - Other Media');
  });

  test('builds a region-aware Google News RSS URL', () => {
    const url = googleNewsRssUrl('bike repair & Portland', 'us');
    expect(url).toContain('https://news.google.com/rss/search?');
    expect(url).toContain('hl=en-US');
    expect(url).toContain('gl=US');
    expect(url).toContain('ceid=US%3Aen');
    expect(url).toContain('bike+repair+%26+Portland');
    expect(googleNewsRssUrl('coffee', 'id')).toContain('gl=ID');
    expect(normalizeRegionCode('bad')).toBe('US');
    expect(normalizeRegionCode('gb')).toBe('GB');
  });
});

describe('Google Trends RSS parsing', () => {
  test('parses keywords, traffic, and nested news items', () => {
    const items = parseTrendsRss(TRENDS_FIXTURE);
    expect(items).toHaveLength(2);
    expect(items[0]!.keyword).toBe('bike repair');
    expect(items[0]!.approxTraffic).toBe('5000+');
    expect(items[0]!.newsTitle).toBe('Bike Repair Demand Keeps Growing');
    expect(items[0]!.newsUrl).toBe('https://news.example/bike');
    expect(items[0]!.publishedAt).toBe('2026-12-15T01:00:00.000Z');
    expect(items[1]!.keyword).toBe('football league');
    expect(parseTrendsRss('<html>error</html>')).toEqual([]);
  });
});

describe('OpenStreetMap geocoding and Overpass helpers', () => {
  test('builds a bounded generic query around coordinates', () => {
    const query = buildOverpassQuery(30.2672, -97.7431, 1_000);
    expect(query).toContain('[out:json]');
    expect(query).toContain('around:1000,30.2672,-97.7431');
    expect(query).toContain('nwr["shop"]');
    expect(query).toContain('nwr["public_transport"]');
    expect(query).toContain('.activity out count');
    expect(query).toContain('.transit out count');
  });

  test('parses activity and transit counts and rejects unusable payloads', () => {
    const json = JSON.stringify({
      elements: [
        { type: 'count', tags: { total: '42' } },
        { type: 'count', tags: { total: '7' } },
      ],
    });
    expect(parseOverpassCounts(json)).toEqual({ activityCount: 42, transitCount: 7 });
    expect(parseOverpassCounts('{"elements":[{"type":"count","tags":{"total":"1"}}]}')).toBeNull();
    expect(parseOverpassCounts('<html>502 Bad Gateway</html>')).toBeNull();
    expect(parseOverpassCounts('{}')).toBeNull();
  });

  test('geocodes areas and builds a live observation from counts', async () => {
    const db = openDatabase(':memory:');
    const state = new DrizzleMetaRepository(db);
    let nominatimUserAgent: string | undefined;
    const fetcher: TextFetcher = async (url, options = {}) => {
      if (url.startsWith('https://nominatim.openstreetmap.org/search')) {
        nominatimUserAgent = options.headers?.['user-agent'];
        return {
          ok: true,
          fromCache: false,
          text: JSON.stringify([{ lat: '30.2672', lon: '-97.7431', display_name: 'Downtown Austin, Texas' }]),
        };
      }
      if (options.method === 'POST') {
        return {
          ok: true,
          fromCache: false,
          text: JSON.stringify({
            elements: [
              { type: 'count', tags: { total: '64' } },
              { type: 'count', tags: { total: '12' } },
            ],
          }),
        };
      }
      return { ok: false, fromCache: false, error: 'unexpected' };
    };
    const geocode = await geocodeArea('Downtown Austin', fetcher);
    expect(geocode).toMatchObject({ ok: true, latitude: 30.2672, longitude: -97.7431, displayName: 'Downtown Austin, Texas' });
    expect(nominatimUserAgent).toBe(NOMINATIM_USER_AGENT);

    const counts = await fetchOverpassCounts(30.2672, -97.7431, fetcher, state);
    expect(counts).toMatchObject({ ok: true, counts: { activityCount: 64, transitCount: 12 } });

    const observation = await observeArea('Downtown Austin', 'Austin, Texas', fetcher, state);
    expect(observation).toMatchObject({
      source: 'osm',
      activityCount: 64,
      transitCount: 12,
      displayName: 'Downtown Austin, Texas',
      latitude: 30.2672,
      longitude: -97.7431,
    });
    closeDatabase(db);
  });

  test('falls back to a baseline observation when geocoding fails', async () => {
    const db = openDatabase(':memory:');
    const state = new DrizzleMetaRepository(db);
    const fetcher: TextFetcher = async () => ({ ok: false, fromCache: false, error: 'HTTP 429' });
    const observation = await observeArea('Unknown Place', 'Somewhere', fetcher, state);
    expect(observation.source).toBe('baseline');
    expect(observation.note).toContain('Geocoding unavailable');
    closeDatabase(db);
  });

  test('retries Overpass mirrors and strips generic area suffixes for geocoding', async () => {
    const db = openDatabase(':memory:');
    const state = new DrizzleMetaRepository(db);
    let overpassCalls = 0;
    let overpassUserAgent: string | undefined;
    let geocodeQueries: string[] = [];
    const fetcher: TextFetcher = async (url, options = {}) => {
      if (url.startsWith('https://nominatim.openstreetmap.org/search')) {
        const query = new URL(url).searchParams.get('q') ?? '';
        geocodeQueries.push(query);
        if (query.includes('District')) return { ok: true, fromCache: false, text: '[]' };
        return {
          ok: true,
          fromCache: false,
          text: JSON.stringify([{ lat: '45.5590', lon: '-122.6445', display_name: 'Alberta, Portland, Oregon' }]),
        };
      }
      overpassCalls++;
      overpassUserAgent = options.headers?.['user-agent'];
      if (overpassCalls <= 4) return { ok: false, fromCache: false, error: 'HTTP 504' };
      return {
        ok: true,
        fromCache: false,
        text: JSON.stringify({
          elements: [
            { type: 'count', tags: { total: '18' } },
            { type: 'count', tags: { total: '20' } },
          ],
        }),
      };
    };
    const observation = await observeArea('Alberta Arts District', 'Portland, Oregon', fetcher, state, {});
    expect(observation).toMatchObject({ source: 'osm', activityCount: 18, transitCount: 20 });
    expect(geocodeQueries).toContain('Alberta Arts District, Portland, Oregon');
    expect(geocodeQueries).toContain('Alberta Arts, Portland, Oregon');
    expect(overpassCalls).toBeGreaterThan(4);
    expect(overpassUserAgent).toBe(OVERPASS_USER_AGENT);
    closeDatabase(db);
  });

  test('reports all Overpass mirrors failing only after retrying within the timeout budget', async () => {
    const db = openDatabase(':memory:');
    const state = new DrizzleMetaRepository(db);
    let calls = 0;
    const fetcher: TextFetcher = async () => {
      calls++;
      return { ok: false, fromCache: false, error: 'HTTP 502' };
    };
    const result = await fetchOverpassCounts(1, 2, fetcher, state, { timeoutMs: 1_500 });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('All Overpass mirrors failed');
    expect(calls).toBe(12);
    closeDatabase(db);
  });
});

describe('robots.txt, URL safety, and article extraction', () => {
  test('evaluates robots groups with longest-match precedence', () => {
    const robots = `
User-agent: *
Disallow: /private/
Allow: /private/public-article
Disallow: /search
Crawl-delay: 5

User-agent: MarketPilot
Disallow: /admin/
`;
    expect(isAllowedByRobots(robots, '/news/bike-repair', 'MarketPilot')).toBe(true);
    expect(isAllowedByRobots(robots, '/admin/dashboard', 'MarketPilot')).toBe(false);
    expect(isAllowedByRobots(robots, '/private/secret', 'MarketPilot')).toBe(true);
    expect(isAllowedByRobots(robots, '/private/public-article', 'OtherBot')).toBe(true);
    expect(isAllowedByRobots(robots, '/private/secret', 'OtherBot')).toBe(false);
    expect(isAllowedByRobots(robots, '/search?q=1', 'OtherBot')).toBe(false);
    const wildcardOnly = 'User-agent: *\nDisallow: /private/\nAllow: /private/public-article\n';
    expect(isAllowedByRobots(wildcardOnly, '/private/secret', 'MarketPilot')).toBe(false);
    expect(isAllowedByRobots(wildcardOnly, '/private/public-article', 'MarketPilot')).toBe(true);
    expect(isAllowedByRobots('', '/anything')).toBe(true);
  });

  test('blocks local and private targets', () => {
    for (const url of [
      'http://localhost:8787/api/config',
      'http://127.0.0.1/x',
      'http://192.168.1.5/x',
      'http://10.0.0.1/x',
      'http://169.254.169.254/latest',
      'file:///etc/passwd',
      'ftp://example.com/file',
      'https://user:pass@example.com/x',
    ]) {
      expect(() => assertSafeUrl(url)).toThrow();
    }
    expect(assertSafeUrl('https://localpaper.example/abc').hostname).toBe('localpaper.example');
  });

  test('scrapeArticle refuses local URLs before any network call', async () => {
    const fetcher: TextFetcher = async () => ({ ok: false, fromCache: false, error: 'should not be called' });
    const result = await scrapeArticle('http://127.0.0.1:8787/secret', fetcher);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('invalid_url');
  });

  test('extracts title, metadata, and readable paragraphs from HTML', () => {
    const article = extractArticleFromHtml(HTML_FIXTURE, 'https://localpaper.example/review');
    expect(article.title).toBe('Review: Neighborhood Bike Repair');
    expect(article.siteName).toBe('Local Paper');
    expect(article.description).toBe('A short review of a bike repair shop in Portland.');
    expect(article.publishedAt).toBe('2026-12-13T09:00:00.000Z');
    expect(article.content).toContain('same-day bike repair');
    expect(article.content).toContain('thirty dollars');
    expect(article.content).not.toContain('Navigation ignored');
    expect(article.content).not.toContain('alert');
    expect(article.content).not.toContain('Footer info');
  });
});

describe('source registry', () => {
  test('contains only generic global free sources', () => {
    const ids = SOURCE_REGISTRY.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SOURCE_REGISTRY).toHaveLength(6);
    expect(ids).toEqual(['google-news', 'google-trends', 'osm-overpass', 'reddit', 'world-bank', 'manual']);
    expect(SOURCE_REGISTRY.every((source) => source.region === 'global')).toBe(true);
    expect(SOURCE_REGISTRY.find((source) => source.id === 'world-bank')?.credibility).toBe('official');
    expect(SOURCE_REGISTRY.find((source) => source.id === 'osm-overpass')?.engine).toBe('overpass');
    expect(SOURCE_REGISTRY.some((source) => source.engine === 'google-news-rss')).toBe(true);
  });
});

describe('query profile and relevance', () => {
  test('tokenizer removes stopwords and generic business noise', () => {
    expect(tokenize('Open a neighborhood bike repair shop with same-day service')).toEqual([
      'neighborhood',
      'bike',
      'repair',
      'same',
      'day',
    ]);
    expect(tokenize('   ')).toEqual([]);
  });

  test('builds specific deduplicated queries for any location and region', () => {
    const profile = buildQueryProfile(BRIEF, getTemplate('local-services'));
    expect(profile.locationShort).toBe('Portland, Oregon');
    expect(profile.regionCode).toBe('US');
    expect(profile.queries[0]).toBe('neighborhood bike Portland, Oregon');
    expect(new Set(profile.queries).size).toBe(profile.queries.length);
    expect(profile.queries.length).toBeGreaterThanOrEqual(3);
    expect(profile.queries.some((query) => query.includes('local services'))).toBe(true);
    expect(profile.queries.some((query) => query.includes('US'))).toBe(true);
  });

  test('relevance accepts on-topic news and rejects crime noise and weak matches', () => {
    const profile = buildQueryProfile(BRIEF, getTemplate('local-services'));
    const good = evaluateNewsRelevance(
      'Neighborhood bike repair demand grows in Portland',
      'Same-day repair service expands for commuters.',
      profile,
    );
    expect(good.accepted).toBe(true);
    expect(good.relevance).toBeGreaterThan(0.3);

    const crime = evaluateNewsRelevance('Bike repair shop owner killed in accident, police say', 'bike repair Portland', profile);
    expect(crime.accepted).toBe(false);

    const weak = evaluateNewsRelevance('City council meets next week', 'bike repair mentioned briefly', profile);
    expect(weak.accepted).toBe(false);

    const unrelated = evaluateNewsRelevance('Fuel prices rise again next month', 'nothing related', profile);
    expect(unrelated.accepted).toBe(false);
    expect(relevanceScore('bike repair same day service', profile)).toBeGreaterThan(0.5);
  });

  test('general templates still match idea-specific words', () => {
    const brief: IdeaBrief = { ...BRIEF, idea: 'Sell custom ceramic desk lamps', categoryId: 'general' };
    const profile = buildQueryProfile(brief, getTemplate('general'));
    expect(profile.ideaTokens).toContain('ceramic');
    expect(profile.ideaTokens).toContain('lamps');
    expect(evaluateNewsRelevance('Custom Ceramic Desk Lamps Are Back', '', profile).accepted).toBe(true);
  });
});

describe('runResearch with an injected fetcher', () => {
  function fakeFetcher(calls: string[]): TextFetcher {
    return async (url, options = {}): Promise<FetchTextResult> => {
      calls.push(url);
      if (url.startsWith('https://news.google.com/rss/search')) {
        return {
          ok: true,
          fromCache: false,
          text: `<rss version="2.0"><channel>
            <item><title>Neighborhood bike repair demand grows in Portland - Local Paper</title><link>https://news.google.com/a</link><description>Same-day bike repair service expands.</description><pubDate>Mon, 14 Dec 2026 08:00:00 GMT</pubDate><source url="https://localpaper.example">Local Paper</source></item>
            <item><title>Bike repair shop owner killed in accident - Local Paper</title><link>https://news.google.com/b</link><description>Police report.</description><source>Local Paper</source></item>
            <item><title>Same-day bike repair service expands across Portland - City News</title><link>https://news.google.com/c</link><description>Commuters welcome faster repairs.</description><source>City News</source></item>
            <item><title>Unrelated cooking recipe - Media Lain</title><link>https://news.google.com/d</link><description>Food.</description><source>Other Media</source></item>
          </channel></rss>`,
        };
      }
      if (url.startsWith('https://trends.google.com/trending/rss')) {
        return { ok: true, fromCache: false, text: TRENDS_FIXTURE };
      }
      if (url.startsWith('https://nominatim.openstreetmap.org/search')) {
        const query = new URL(url).searchParams.get('q') ?? '';
        if (query.includes('Downtown')) {
          return {
            ok: true,
            fromCache: false,
            text: JSON.stringify([{ lat: '45.5231', lon: '-122.6765', display_name: 'Downtown Portland, Oregon' }]),
          };
        }
        return {
          ok: true,
          fromCache: false,
          text: JSON.stringify([{ lat: '45.5590', lon: '-122.6445', display_name: 'Alberta Arts District, Portland' }]),
        };
      }
      if (url.includes('overpass') && options.method === 'POST') {
        const query = new URLSearchParams(options.body ?? '').get('data') ?? '';
        const activity = query.includes('45.5231') ? '42' : '18';
        const transit = query.includes('45.5231') ? '12' : '20';
        return {
          ok: true,
          fromCache: false,
          text: JSON.stringify({
            elements: [
              { type: 'count', tags: { total: activity } },
              { type: 'count', tags: { total: transit } },
            ],
          }),
        };
      }
      if (url.includes('reddit.com')) return { ok: false, fromCache: false, error: 'HTTP 403' };
      return { ok: false, fromCache: false, error: `unexpected fetch ${url}` };
    };
  }

  test('collects, filters, deduplicates, and enriches live research without network', async () => {
    const db = openDatabase(':memory:');
    const calls: string[] = [];
    const bundle = await runResearch(
      BRIEF,
      getTemplate('local-services'),
      { fetcher: fakeFetcher(calls), overpassState: new DrizzleMetaRepository(db) },
      { offline: false },
    );

    expect(bundle.regionCode).toBe('US');
    expect(bundle.signals.length).toBeGreaterThanOrEqual(3);
    expect(bundle.signals.every((signal) => !/killed|Unrelated cooking recipe/i.test(signal.title))).toBe(true);
    expect(bundle.signals.some((signal) => signal.sourceId === 'google-news')).toBe(true);
    expect(bundle.signals.some((signal) => signal.type === 'trend' && signal.title.includes('bike repair'))).toBe(true);
    expect(bundle.signals.filter((signal) => signal.sourceId === 'google-news')).toHaveLength(2);

    const googleStat = bundle.sourceStats.find((stat) => stat.id === 'google-news')!;
    expect(googleStat.status).toBe('ok');
    expect(googleStat.count).toBe(2);
    expect(bundle.sourceStats.find((stat) => stat.id === 'reddit')?.status).toBe('error');
    expect(bundle.sourceStats.find((stat) => stat.id === 'reddit')?.note).toContain('403');
    expect(bundle.sourceStats.find((stat) => stat.id === 'world-bank')?.status).toBe('ok');
    expect(bundle.sourceStats.find((stat) => stat.id === 'manual')?.status).toBe('skipped');

    const osmStat = bundle.sourceStats.find((stat) => stat.id === 'osm-overpass')!;
    expect(osmStat.status).toBe('ok');
    expect(osmStat.count).toBe(2);
    expect(bundle.locationObservations?.['Downtown Portland']).toMatchObject({
      source: 'osm',
      activityCount: 42,
      transitCount: 12,
      displayName: 'Downtown Portland, Oregon',
    });
    expect(bundle.locationObservations?.['Alberta Arts District']).toMatchObject({
      source: 'osm',
      activityCount: 18,
      transitCount: 20,
    });
    expect(bundle.trendsStatus).toBe('ok');
    expect(bundle.trendKeywords.find((trend) => trend.keyword === 'bike repair')?.matched).toBe(true);
    expect(bundle.trendKeywords.find((trend) => trend.keyword === 'football league')?.matched).toBe(false);
    expect(bundle.momentum.signalCount).toBe(bundle.signals.length);
    expect(bundle.momentum.matchedTrendCount).toBe(1);
    expect(bundle.momentum.score).toBeGreaterThan(25);
    expect(bundle.queryTerms[0]).toBe('neighborhood bike Portland, Oregon');
    expect(bundle.notes.join(' ')).toContain('OpenStreetMap observations are available for 2 of 2');
    expect(calls.some((url) => url.includes('news.google.com'))).toBe(true);
    expect(calls.some((url) => url.includes('nominatim.openstreetmap.org'))).toBe(true);
    closeDatabase(db);
  });

  test('offline mode skips the network and keeps manual signals', async () => {
    const db = openDatabase(':memory:');
    const calls: string[] = [];
    const bundle = await runResearch(
      { ...BRIEF, manualSignals: [{ text: 'Customer note: same-day bike repair is hard to find in Portland.' }] },
      getTemplate('local-services'),
      { fetcher: fakeFetcher(calls), overpassState: new DrizzleMetaRepository(db) },
      { offline: true },
    );
    expect(calls).toHaveLength(0);
    expect(bundle.signals).toHaveLength(1);
    expect(bundle.signals[0]!.sourceId).toBe('manual');
    expect(bundle.signals[0]!.id).toBe('s1');
    expect(bundle.locationObservations).toBeUndefined();
    expect(bundle.sourceStats.find((stat) => stat.id === 'google-news')?.status).toBe('skipped');
    expect(bundle.sourceStats.find((stat) => stat.id === 'osm-overpass')?.status).toBe('skipped');
    expect(bundle.sourceStats.find((stat) => stat.id === 'world-bank')?.status).toBe('ok');
    expect(bundle.sourceStats.find((stat) => stat.id === 'manual')?.status).toBe('ok');
    expect(bundle.notes.join(' ')).toContain('Offline mode');
    closeDatabase(db);
  });
});

describe('SQLite-backed text fetcher', () => {
  let server: ReturnType<typeof Bun.serve>;
  let calls = 0;
  let shouldFail = false;
  beforeAll(() => {
    server = Bun.serve({
      port: 0,
      fetch() {
        calls++;
        if (shouldFail) return new Response('upstream error', { status: 500 });
        return new Response(`payload-${calls}`, { status: 200 });
      },
    });
  });
  afterAll(() => server.stop(true));

  test('caches successful responses, respects refresh, and serves stale cache on errors', async () => {
    const db = openDatabase(':memory:');
    const cache = new DrizzleCacheRepository(db);
    const fetcher = createCachedTextFetcher(cache, { offline: false });
    const url = `http://127.0.0.1:${server.port}/data`;
    calls = 0;
    shouldFail = false;

    const first = await fetcher(url, { ttlMs: 60_000 });
    expect(first.ok).toBe(true);
    expect(first.fromCache).toBe(false);
    expect(first.text).toBe('payload-1');

    const second = await fetcher(url, { ttlMs: 60_000 });
    expect(second.ok).toBe(true);
    expect(second.fromCache).toBe(true);
    expect(second.text).toBe('payload-1');
    expect(calls).toBe(1);

    shouldFail = true;
    const refreshed = await fetcher(url, { ttlMs: 60_000, refresh: true });
    expect(refreshed.ok).toBe(true);
    expect(refreshed.stale).toBe(true);
    expect(refreshed.text).toBe('payload-1');
    expect(calls).toBe(2);

    const missing = await fetcher(`http://127.0.0.1:${server.port}/missing`, { ttlMs: 60_000 });
    expect(missing.ok).toBe(false);
    expect(missing.error).toContain('500');

    const offlineFetcher = createCachedTextFetcher(cache, { offline: true });
    expect((await offlineFetcher(url)).error).toContain('Offline');
    closeDatabase(db);
  });
});
