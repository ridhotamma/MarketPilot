import type { IdeaBrief } from '~/shared/types';
import type { BusinessTemplate } from '~/shared/data/templates';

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
  'start',
  'starting',
  'launch',
  'open',
  'opening',
  'service',
  'services',
  'shop',
  'store',
]);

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
  locationShort: string;
  weights: Map<string, number>;
  templateLabel: string;
  regionCode: string;
  queries: string[];
}

export function buildQueryProfile(brief: IdeaBrief, template: BusinessTemplate): QueryProfile {
  const weights = new Map<string, number>();
  const setWeight = (token: string, weight: number) => weights.set(token, Math.max(weights.get(token) ?? 0, weight));

  for (const keyword of [...template.keywords, ...template.searchTerms]) {
    const phrase = keyword.toLowerCase().trim();
    if (phrase.includes(' ')) setWeight(phrase, 2.4);
    for (const token of tokenize(phrase)) setWeight(token, 1.8);
  }
  for (const synonym of template.synonyms) {
    const phrase = synonym.toLowerCase().trim();
    if (phrase.includes(' ')) setWeight(phrase, 1.1);
    for (const token of tokenize(phrase)) setWeight(token, 0.9);
  }

  const ideaTokens = [...new Set(tokenize(brief.idea))];
  for (const token of ideaTokens) setWeight(token, 3);

  const locationShort = brief.location.replace(/\s+/g, ' ').trim() || 'local market';
  const regionCode = brief.regionCode || 'US';
  const ideaCore = ideaTokens.slice(0, 2).join(' ');
  const templateLabel = template.id === 'general' ? 'small business' : template.shortLabel.toLowerCase();

  const rawQueries = [
    `${ideaCore || templateLabel} ${locationShort}`,
    `${templateLabel} ${locationShort} demand`,
    `${templateLabel} business trends`,
    `${ideaCore || templateLabel} trends ${regionCode}`,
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

  return { ideaTokens, ideaCore, locationShort, weights, templateLabel, regionCode, queries };
}
