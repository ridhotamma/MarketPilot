import { count, eq, lte } from 'drizzle-orm';
import type { Db } from '~/server/kernel/database';
import { httpCache } from '~/server/kernel/database/schema';
import type { HttpCacheEntry, HttpCacheRepository } from '~/server/modules/research/application/ports';

/** Drizzle/SQLite adapter for the `http_cache` table. */
export class DrizzleCacheRepository implements HttpCacheRepository {
  constructor(private readonly db: Db) {}

  get(cacheKey: string): HttpCacheEntry | null {
    return this.db.select().from(httpCache).where(eq(httpCache.cacheKey, cacheKey)).get() ?? null;
  }

  set(entry: HttpCacheEntry): void {
    this.db
      .insert(httpCache)
      .values(entry)
      .onConflictDoUpdate({
        target: httpCache.cacheKey,
        set: {
          url: entry.url,
          status: entry.status,
          body: entry.body,
          fetchedAt: entry.fetchedAt,
          expiresAt: entry.expiresAt,
        },
      })
      .run();
  }

  delete(cacheKey: string): void {
    this.db.delete(httpCache).where(eq(httpCache.cacheKey, cacheKey)).run();
  }

  /** Remove expired rows; returns number of deleted entries. */
  pruneExpired(now = Date.now()): number {
    return this.db.delete(httpCache).where(lte(httpCache.expiresAt, now)).returning({ cacheKey: httpCache.cacheKey }).all()
      .length;
  }

  count(): number {
    return this.db.select({ count: count() }).from(httpCache).get()?.count ?? 0;
  }
}
