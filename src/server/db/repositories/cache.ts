import type { Db } from '~/server/db/database';

export interface CacheEntry {
  cacheKey: string;
  url: string;
  status: number;
  body: string;
  fetchedAt: number;
  expiresAt: number;
}

interface CacheRow {
  cache_key: string;
  url: string;
  status: number;
  body: string;
  fetched_at: number;
  expires_at: number;
}

function rowToEntry(row: CacheRow): CacheEntry {
  return {
    cacheKey: row.cache_key,
    url: row.url,
    status: row.status,
    body: row.body,
    fetchedAt: row.fetched_at,
    expiresAt: row.expires_at,
  };
}

export function getCacheEntry(db: Db, cacheKey: string): CacheEntry | null {
  const row = db.query<CacheRow, [string]>('SELECT * FROM http_cache WHERE cache_key = ?1').get(cacheKey);
  return row ? rowToEntry(row) : null;
}

export function setCacheEntry(
  db: Db,
  entry: { cacheKey: string; url: string; status: number; body: string; fetchedAt: number; expiresAt: number },
): void {
  db.query(
    `INSERT INTO http_cache (cache_key, url, status, body, fetched_at, expires_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(cache_key) DO UPDATE SET
       url = excluded.url, status = excluded.status, body = excluded.body,
       fetched_at = excluded.fetched_at, expires_at = excluded.expires_at`,
  ).run(entry.cacheKey, entry.url, entry.status, entry.body, entry.fetchedAt, entry.expiresAt);
}

export function deleteCacheEntry(db: Db, cacheKey: string): void {
  db.query('DELETE FROM http_cache WHERE cache_key = ?1').run(cacheKey);
}

/** Remove expired rows; returns number of deleted entries. */
export function pruneExpiredCache(db: Db, now = Date.now()): number {
  return db.query('DELETE FROM http_cache WHERE expires_at <= ?1').run(now).changes;
}

export function countCacheEntries(db: Db): number {
  return db.query<{ count: number }, []>('SELECT COUNT(*) AS count FROM http_cache').get()?.count ?? 0;
}
