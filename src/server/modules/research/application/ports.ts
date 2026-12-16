export interface FetchTextOptions {
  ttlMs?: number;
  timeoutMs?: number;
  headers?: Record<string, string>;
  refresh?: boolean;
  method?: 'GET' | 'POST';
  body?: string;
  noCache?: boolean;
  /** Only cache a 2xx body when this predicate returns true. */
  cacheIf?: (text: string) => boolean;
}

export interface FetchTextResult {
  ok: boolean;
  text?: string;
  status?: number;
  fromCache: boolean;
  stale?: boolean;
  error?: string;
}

/** Port: polite HTTP text gateway with optional persistent cache. */
export type TextFetcher = (url: string, options?: FetchTextOptions) => Promise<FetchTextResult>;

export interface HttpCacheEntry {
  cacheKey: string;
  url: string;
  status: number;
  body: string;
  fetchedAt: number;
  expiresAt: number;
}

/** Port: HTTP response cache owned by the research context. */
export interface HttpCacheRepository {
  get(cacheKey: string): HttpCacheEntry | null;
  set(entry: HttpCacheEntry): void;
}

/** Port: small key/value store for source runtime markers (e.g. Overpass backoff). */
export interface MetaRepository {
  get(key: string): string | null;
  set(key: string, value: string): void;
  delete(key: string): void;
}
