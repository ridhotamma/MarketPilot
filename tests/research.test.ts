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
  googleNewsRssUrl,
  isAllowedByRobots,
  mapSourceNameToId,
  parseFeed,
  parseOverpassResponse,
  parseTrendsRss,
  relevanceScore,
  runResearch,
  scrapeArticle,
  stripHtml,
  tokenize,
  type FetchTextResult,
  type TextFetcher,
} from '~/server/modules/research';
import { getCategory } from '~/shared/data/categories';
import type { IdeaBrief } from '~/shared/types';

const RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Sample Feed</title>
  <item>
    <title>5 Ayam Geprek Sambal Matah Spots in Bandung</title>
    <link>https://example.com/ayam-geprek</link>
    <description><![CDATA[<p>Recommended <b>ayam geprek</b> with fresh sambal in Bandung &amp; beyond.</p>]]></description>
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
    <title>Palm Sugar Milk Coffee Trends</title>
    <link rel="alternate" href="https://example.org/coffee" />
    <summary type="html">&lt;p&gt;A look at &lt;em&gt;coffee&lt;/em&gt; trends.&lt;/p&gt;</summary>
    <published>2026-12-10T08:00:00Z</published>
    <author><name>Editorial</name></author>
  </entry>
</feed>`;

const TRENDS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0">
<channel><title>Daily Search Trends</title>
<item>
  <title>ayam geprek</title>
  <ht:approx_traffic>5000+</ht:approx_traffic>
  <pubDate>Tue, 15 Dec 2026 01:00:00 GMT</pubDate>
  <link>https://trends.google.com/trends/trendingsearches/daily?geo=ID</link>
  <ht:news_item>
    <ht:news_item_title>Ayam Geprek Keeps Growing</ht:news_item_title>
    <ht:news_item_url>https://news.example/ayam</ht:news_item_url>
    <ht:news_item_source>Sample Media</ht:news_item_source>
  </ht:news_item>
</item>
<item><title>football league</title><ht:approx_traffic>20000+</ht:approx_traffic></item>
</channel></rss>`;

const HTML_FIXTURE = `<!doctype html><html><head>
<title>Page title</title>
<meta property="og:title" content="Review: Bu Nenah Smashed Chicken" />
<meta property="og:site_name" content="Ayo Bandung" />
<meta name="description" content="A short review of smashed chicken in Cibiru." />
<meta property="article:published_time" content="2026-12-13T09:00:00Z" />
</head><body>
<nav>Navigation ignored</nav>
<article>
  <h1>Review: Bu Nenah Smashed Chicken</h1>
  <p>This small stall is known for its spicy sambal and tender fried chicken, with long queues at lunch time.</p>
  <p>Prices start around twenty thousand rupiah per portion with a generous serving of rice for one adult.</p>
  <script>alert('xss')</script>
</article>
<footer>Footer info</footer>
</body></html>`;

const BRIEF: IdeaBrief = {
  idea: 'Sell ayam geprek sambal matah in Bandung',
  categoryId: 'fried-chicken',
  city: 'Bandung City',
  budget: 15_000_000,
  channels: ['takeaway', 'delivery'],
};

describe('RSS and Google News parsing', () => {
  test('parses RSS items with cleaned HTML, source, and ISO date', () => {
    const items = parseFeed(RSS_FIXTURE);
    expect(items).toHaveLength(2);
    expect(items[0]!.title).toBe('5 Ayam Geprek Sambal Matah Spots in Bandung');
    expect(items[0]!.link).toBe('https://example.com/ayam-geprek');
    expect(items[0]!.summary).toBe('Recommended ayam geprek with fresh sambal in Bandung & beyond.');
    expect(items[0]!.sourceName).toBe('Sample Media');
    expect(items[0]!.publishedAt).toBe('2026-12-14T10:00:00.000Z');
    expect(items[1]!.publishedAt).toBeUndefined();
  });

  test('parses Atom entries', () => {
    const items = parseFeed(ATOM_FIXTURE);
    expect(items).toHaveLength(1);
    expect(items[0]!.title).toBe('Palm Sugar Milk Coffee Trends');
    expect(items[0]!.link).toBe('https://example.org/coffee');
    expect(items[0]!.summary).toBe('A look at coffee trends.');
    expect(items[0]!.publishedAt).toBe('2026-12-10T08:00:00.000Z');
  });

  test('rejects non-feed payloads and strips HTML safely', () => {
    expect(parseFeed('<html><body>Not a feed</body></html>')).toEqual([]);
    expect(parseFeed('')).toEqual([]);
    expect(stripHtml('<p>Hello <b>world</b> &amp; universe</p>')).toBe('Hello world & universe');
    expect(cleanGoogleNewsTitle('Headline - detikFood', 'detikFood')).toBe('Headline');
    expect(cleanGoogleNewsTitle('Headline - Other Media', 'detikFood')).toBe('Headline - Other Media');
  });

  test('builds an encoded Google News RSS URL', () => {
    const url = googleNewsRssUrl('ayam geprek & bandung');
    expect(url).toContain('https://news.google.com/rss/search?');
    expect(url).toContain('hl=id');
    expect(url).toContain('gl=ID');
    expect(url).toContain('ceid=ID%3Aid');
    expect(url).toContain('ayam+geprek+%26+bandung');
  });
});

describe('Google Trends RSS parsing', () => {
  test('parses keywords, traffic, and nested news items', () => {
    const items = parseTrendsRss(TRENDS_FIXTURE);
    expect(items).toHaveLength(2);
    expect(items[0]!.keyword).toBe('ayam geprek');
    expect(items[0]!.approxTraffic).toBe('5000+');
    expect(items[0]!.newsTitle).toBe('Ayam Geprek Keeps Growing');
    expect(items[0]!.newsUrl).toBe('https://news.example/ayam');
    expect(items[0]!.publishedAt).toBe('2026-12-15T01:00:00.000Z');
    expect(items[1]!.keyword).toBe('football league');
    expect(parseTrendsRss('<html>error</html>')).toEqual([]);
  });
});

describe('Overpass helpers', () => {
  test('builds a bounded read-only query', () => {
    const query = buildOverpassQuery();
    expect(query).toContain('[out:json]');
    expect(query).toContain('restaurant|cafe|fast_food');
    expect(query).toContain('out center');
    expect(query).toContain('-6.9698,107.5453,-6.8368,107.7395');
  });

  test('parses nodes and way/relation centres, rejects HTML error pages', () => {
    const json = JSON.stringify({
      elements: [
        { type: 'node', lat: -6.9, lon: 107.6, tags: { amenity: 'cafe' } },
        { type: 'way', center: { lat: -6.91, lon: 107.61 }, tags: { amenity: 'restaurant' } },
        { type: 'node' },
      ],
    });
    const points = parseOverpassResponse(json)!;
    expect(points).toHaveLength(2);
    expect(points[0]).toEqual({ lat: -6.9, lon: 107.6, kind: 'cafe' });
    expect(parseOverpassResponse('<html>502 Bad Gateway</html>')).toBeNull();
    expect(parseOverpassResponse('{}')).toBeNull();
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
    // A specific user-agent group replaces the wildcard group (RFC 9309).
    expect(isAllowedByRobots(robots, '/news/ayam-geprek', 'MarketPilot')).toBe(true);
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
    expect(assertSafeUrl('https://food.detik.com/abc').hostname).toBe('food.detik.com');
  });

  test('scrapeArticle refuses local URLs before any network call', async () => {
    const fetcher: TextFetcher = async () => ({ ok: false, fromCache: false, error: 'should not be called' });
    const result = await scrapeArticle('http://127.0.0.1:8787/secret', fetcher);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('invalid_url');
  });

  test('extracts title, metadata, and readable paragraphs from HTML', () => {
    const article = extractArticleFromHtml(HTML_FIXTURE, 'https://ayobandung.com/review');
    expect(article.title).toBe('Review: Bu Nenah Smashed Chicken');
    expect(article.siteName).toBe('Ayo Bandung');
    expect(article.description).toBe('A short review of smashed chicken in Cibiru.');
    expect(article.publishedAt).toBe('2026-12-13T09:00:00.000Z');
    expect(article.content).toContain('spicy sambal');
    expect(article.content).toContain('twenty thousand rupiah');
    expect(article.content).not.toContain('Navigation ignored');
    expect(article.content).not.toContain('alert');
    expect(article.content).not.toContain('Footer info');
  });
});

describe('source registry', () => {
  test('has unique ids and maps Google News outlet names', () => {
    const ids = SOURCE_REGISTRY.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SOURCE_REGISTRY).toHaveLength(29);
    expect(ids).toContain('detik-food');
    expect(ids).toContain('bps-bandung');
    expect(ids).toContain('osm-overpass');
    expect(SOURCE_REGISTRY.find((source) => source.id === 'bps-bandung')?.credibility).toBe('official');
    expect(SOURCE_REGISTRY.some((source) => source.engine === 'direct-rss' && source.feedUrl?.startsWith('https://'))).toBe(true);
    expect(mapSourceNameToId('detikFood')).toBe('detik-food');
    expect(mapSourceNameToId('Kompas.com')).toBe('kompas-food');
    expect(mapSourceNameToId('Ayo Bandung')).toBe('ayobandung');
    expect(mapSourceNameToId('AyoBandung.com')).toBe('ayobandung');
    expect(mapSourceNameToId('Tribun Jabar')).toBe('tribun-jabar');
    expect(mapSourceNameToId('CNBC Indonesia')).toBe('cnbc-indonesia');
    expect(mapSourceNameToId('Unknown Outlet')).toBe('google-news');
  });
});

describe('query profile and relevance', () => {
  test('tokenizer removes stopwords and city/business noise', () => {
    expect(tokenize('Sell ayam geprek sambal matah in Bandung for a small business')).toEqual([
      'ayam',
      'geprek',
      'sambal',
      'matah',
    ]);
    expect(tokenize('   ')).toEqual([]);
  });

  test('builds specific deduplicated news queries', () => {
    const profile = buildQueryProfile(BRIEF, getCategory('fried-chicken'));
    expect(profile.ideaTokens).toEqual(['ayam', 'geprek', 'sambal', 'matah']);
    expect(profile.queries[0]).toBe('ayam geprek Bandung');
    expect(new Set(profile.queries).size).toBe(profile.queries.length);
    expect(profile.queries.length).toBeGreaterThanOrEqual(3);
    expect(profile.queries.some((query) => query.includes('SMEs'))).toBe(true);
  });

  test('relevance accepts on-topic news and rejects crime noise and weak matches', () => {
    const profile = buildQueryProfile(BRIEF, getCategory('fried-chicken'));
    const good = evaluateNewsRelevance(
      '5 Ayam Geprek Sambal Matah Spots in Bandung',
      'Fresh sambal and crispy chicken.',
      profile,
    );
    expect(good.accepted).toBe(true);
    expect(good.relevance).toBeGreaterThan(0.5);

    const crime = evaluateNewsRelevance(
      'Penjual Sempol Tewas Dibunuh Teman Dekat di Bandung, Pelaku Ditangkap Saat Jualan Ayam Geprek',
      'ayam geprek bandung',
      profile,
    );
    expect(crime.accepted).toBe(false);

    const weak = evaluateNewsRelevance(
      'Makanan Sehat Tinggi Garam hingga Makanan Favorit Presiden',
      'ayam geprek disebut',
      profile,
    );
    expect(weak.accepted).toBe(false);

    const unrelated = evaluateNewsRelevance('Fuel Prices Rise Again Next Month', 'nothing related', profile);
    expect(unrelated.accepted).toBe(false);
    expect(relevanceScore('ayam geprek sambal matah', profile)).toBe(1);
  });

  test('general categories still match idea-specific words', () => {
    const brief: IdeaBrief = { ...BRIEF, idea: 'Sell chocolate cheese martabak', categoryId: 'general' };
    const profile = buildQueryProfile(brief, getCategory('general'));
    expect(profile.ideaTokens).toEqual(['chocolate', 'cheese', 'martabak']);
    expect(evaluateNewsRelevance('Chocolate Cheese Martabak Is Back in Bandung', '', profile).accepted).toBe(true);
  });
});

describe('runResearch with an injected fetcher', () => {
  function fakeFetcher(calls: string[]): TextFetcher {
    return async (url, options = {}): Promise<FetchTextResult> => {
      calls.push(url);
      if (url === 'https://food.detik.com/rss') {
        return {
          ok: true,
          fromCache: false,
          text: `<rss version="2.0"><channel>
            <item><title>Ayam Geprek Sambal Matah Favorit di Bandung</title><link>https://food.detik.com/1</link><description>Pedas dan gurih.</description><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item>
            <item><title>Penjual Sempol Tewas Dibunuh Saat Jualan Ayam Geprek</title><link>https://food.detik.com/2</link><description>kriminal</description></item>
            <item><title>Makanan Sehat Tinggi Garam</title><link>https://food.detik.com/3</link><description>ayam geprek</description></item>
          </channel></rss>`,
        };
      }
      if (url.startsWith('https://news.google.com/rss/search')) {
        return {
          ok: true,
          fromCache: false,
          text: `<rss version="2.0"><channel>
            <item><title>Ayam Geprek Sambal Matah Kian Digemari di Bandung - Kompas.com</title><link>https://news.google.com/a</link><description>Kuliner pedas.</description><pubDate>Mon, 14 Dec 2026 08:00:00 GMT</pubDate><source url="https://kompas.com">Kompas.com</source></item>
            <item><title>Sambal Jadi Andalan Ayam Penyet Bu Nenah di Cibiru - Ayo Bandung</title><link>https://news.google.com/b</link><description>Ayam geprek sambal matah.</description><source url="https://ayobandung.com">Ayo Bandung</source></item>
            <item><title>Resep Kopi Susu Gula Aren - Media Lain</title><link>https://news.google.com/c</link><description>Minuman.</description><source>Media Lain</source></item>
          </channel></rss>`,
        };
      }
      if (url.startsWith('https://trends.google.com/trending/rss')) return { ok: true, fromCache: false, text: TRENDS_FIXTURE };
      if (url.includes('overpass') && options.method === 'POST') {
        const elements = [] as unknown[];
        for (let index = 0; index < 25; index++)
          elements.push({
            type: 'node',
            lat: -6.88485 + (index % 5) * 0.0004,
            lon: 107.61525 + (index % 4) * 0.0004,
            tags: { amenity: 'cafe' },
          });
        for (let index = 0; index < 15; index++)
          elements.push({
            type: 'node',
            lat: -6.95065 + (index % 4) * 0.0004,
            lon: 107.65357 + (index % 3) * 0.0004,
            tags: { amenity: 'restaurant' },
          });
        return { ok: true, fromCache: false, text: JSON.stringify({ elements }) };
      }
      if (url.includes('reddit.com')) return { ok: false, fromCache: false, error: 'HTTP 403' };
      if (url.endsWith('/rss') || url.endsWith('/feed'))
        return { ok: true, fromCache: false, text: '<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>' };
      return { ok: true, fromCache: false, text: '<rss version="2.0"><channel></channel></rss>' };
    };
  }

  test('collects, filters, deduplicates, and enriches live research without network', async () => {
    const db = openDatabase(':memory:');
    const calls: string[] = [];
    const bundle = await runResearch(
      BRIEF,
      getCategory('fried-chicken'),
      { fetcher: fakeFetcher(calls), overpassState: new DrizzleMetaRepository(db) },
      { offline: false },
    );

    expect(bundle.signals.length).toBeGreaterThanOrEqual(3);
    expect(
      bundle.signals.every((signal) => !/Tewas Dibunuh|Makanan Sehat Tinggi Garam|Kopi Susu Gula Aren/.test(signal.title)),
    ).toBe(true);
    expect(bundle.signals.some((signal) => signal.sourceId === 'detik-food')).toBe(true);
    expect(bundle.signals.some((signal) => signal.sourceId === 'kompas-food')).toBe(true);
    expect(bundle.signals.some((signal) => signal.sourceId === 'ayobandung')).toBe(true);
    expect(bundle.signals.some((signal) => signal.type === 'trend' && signal.title.includes('ayam geprek'))).toBe(true);

    const detikStat = bundle.sourceStats.find((stat) => stat.id === 'detik-food')!;
    expect(detikStat.status).toBe('ok');
    expect(detikStat.count).toBeGreaterThanOrEqual(1);
    expect(bundle.sourceStats.find((stat) => stat.id === 'reddit')?.status).toBe('error');
    expect(bundle.sourceStats.find((stat) => stat.id === 'reddit')?.note).toContain('403');
    expect(bundle.sourceStats.find((stat) => stat.id === 'bps-bandung')?.status).toBe('ok');

    expect(bundle.poiStatus).toBe('live');
    expect(bundle.osmCounts?.coblong).toBe(25);
    expect(bundle.osmCounts?.buahbatu).toBe(15);
    expect(bundle.trendsStatus).toBe('ok');
    expect(bundle.trendKeywords.find((trend) => trend.keyword === 'ayam geprek')?.matched).toBe(true);
    expect(bundle.trendKeywords.find((trend) => trend.keyword === 'football league')?.matched).toBe(false);
    expect(bundle.momentum.signalCount).toBe(bundle.signals.length);
    expect(bundle.momentum.matchedTrendCount).toBe(1);
    expect(bundle.momentum.score).toBeGreaterThan(25);
    expect(bundle.queryTerms[0]).toBe('ayam geprek Bandung');
    expect(bundle.notes.join(' ')).toContain('OpenStreetMap');
    expect(calls.some((url) => url.includes('news.google.com'))).toBe(true);
    closeDatabase(db);
  });

  test('offline mode skips the network and keeps manual signals', async () => {
    const db = openDatabase(':memory:');
    const calls: string[] = [];
    const bundle = await runResearch(
      { ...BRIEF, manualSignals: [{ text: 'Google Maps review: great sambal, 15 minute queue at lunch.' }] },
      getCategory('fried-chicken'),
      { fetcher: fakeFetcher(calls), overpassState: new DrizzleMetaRepository(db) },
      { offline: true },
    );
    expect(calls).toHaveLength(0);
    expect(bundle.signals).toHaveLength(1);
    expect(bundle.signals[0]!.sourceId).toBe('manual');
    expect(bundle.signals[0]!.id).toBe('s1');
    expect(bundle.poiStatus).toBe('fallback');
    expect(bundle.osmCounts).toBeUndefined();
    expect(bundle.sourceStats.find((stat) => stat.id === 'detik-food')?.status).toBe('skipped');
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
