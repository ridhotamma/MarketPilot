import type { IdeaBrief } from '~/shared/types';
import type { CategoryTemplate } from '~/shared/data/categories';

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'into',
  'that',
  'this',
  'your',
  'you',
  'our',
  'are',
  'was',
  'were',
  'will',
  'can',
  'how',
  'what',
  'where',
  'when',
  'who',
  'why',
  'a',
  'an',
  'to',
  'of',
  'in',
  'on',
  'at',
  'by',
  'or',
  'is',
  'yang',
  'dan',
  'di',
  'ke',
  'dari',
  'untuk',
  'dengan',
  'atau',
  'pada',
  'dalam',
  'akan',
  'ini',
  'itu',
  'sebagai',
  'agar',
  'bisa',
  'juga',
  'saya',
  'mau',
  'ingin',
  'jual',
  'jualan',
  'menjual',
  'berjualan',
  'usaha',
  'bisnis',
  'ide',
  'buat',
  'bikin',
  'membuat',
  'produk',
  'kota',
  'kabupaten',
  'kecamatan',
  'bandung',
  'cimahi',
  'bogor',
  'depok',
  'bekasi',
  'jakarta',
  'jabar',
  'jawa',
  'barat',
  'indonesia',
  'dekat',
  'sekitar',
  'kawasan',
  'tempat',
  'strategis',
  'modal',
  'kecil',
  'rumahan',
  'serta',
  'oleh',
  'para',
  'lebih',
  'sangat',
  'sudah',
  'belum',
  'masih',
  'harus',
  'dapat',
  'banyak',
  'sedikit',
  'city',
  'sell',
  'selling',
  'business',
  'small',
  'local',
  'area',
  'around',
  'best',
  'new',
  'good',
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
