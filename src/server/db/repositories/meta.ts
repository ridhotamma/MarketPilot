import type { Db } from '~/server/db/database';

export function getMeta(db: Db, key: string): string | null {
  const row = db.query<{ value: string }, [string]>('SELECT value FROM app_meta WHERE key = ?1').get(key);
  return row?.value ?? null;
}

export function setMeta(db: Db, key: string, value: string): void {
  db.query(
    `INSERT INTO app_meta (key, value, updated_at) VALUES (?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(key, value, new Date().toISOString());
}

export function deleteMeta(db: Db, key: string): void {
  db.query('DELETE FROM app_meta WHERE key = ?1').run(key);
}
