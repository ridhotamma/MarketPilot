import type { Db } from '~/server/kernel/database';
import type { MetaRepository } from '../application/ports';

/** SQLite adapter for the `app_meta` key/value table. */
export class SqliteMetaRepository implements MetaRepository {
  constructor(private readonly db: Db) {}

  get(key: string): string | null {
    const row = this.db.query<{ value: string }, [string]>('SELECT value FROM app_meta WHERE key = ?1').get(key);
    return row?.value ?? null;
  }

  set(key: string, value: string): void {
    this.db
      .query(
        `INSERT INTO app_meta (key, value, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .run(key, value, new Date().toISOString());
  }

  delete(key: string): void {
    this.db.query('DELETE FROM app_meta WHERE key = ?1').run(key);
  }
}
