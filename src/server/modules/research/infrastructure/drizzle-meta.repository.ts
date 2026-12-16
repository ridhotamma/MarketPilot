import { eq } from 'drizzle-orm';
import type { Db } from '~/server/kernel/database';
import { appMeta } from '~/server/kernel/database/schema';
import type { MetaRepository } from '~/server/modules/research/application/ports';

/** Drizzle/SQLite adapter for the `app_meta` key/value table. */
export class DrizzleMetaRepository implements MetaRepository {
  constructor(private readonly db: Db) {}

  get(key: string): string | null {
    return this.db.select({ value: appMeta.value }).from(appMeta).where(eq(appMeta.key, key)).get()?.value ?? null;
  }

  set(key: string, value: string): void {
    const updatedAt = new Date().toISOString();
    this.db
      .insert(appMeta)
      .values({ key, value, updatedAt })
      .onConflictDoUpdate({ target: appMeta.key, set: { value, updatedAt } })
      .run();
  }

  delete(key: string): void {
    this.db.delete(appMeta).where(eq(appMeta.key, key)).run();
  }
}
