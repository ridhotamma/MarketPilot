import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { drizzle, type BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from '~/server/kernel/database/schema';

/** Drizzle ORM client bound to the local SQLite database. */
export type Db = BunSQLiteDatabase<typeof schema> & { $client: Database };

const DEFAULT_DATABASE_PATH = 'data/marketpilot.sqlite';
const MIGRATIONS_FOLDER = path.resolve(import.meta.dir, '../../../../drizzle');

/** Open SQLite, configure pragmas, and apply pending Drizzle migrations. */
export function openDatabase(databasePath = process.env.DATABASE_PATH || DEFAULT_DATABASE_PATH): Db {
  if (databasePath !== ':memory:') {
    mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });
  }
  const sqlite = new Database(databasePath, { create: true });
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  if (databasePath !== ':memory:') {
    try {
      sqlite.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // WAL is an optimization; some filesystems do not support it.
    }
  }
  const db = drizzle({ client: sqlite, schema });
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}

/** Close the underlying SQLite connection (mainly for tests and CLI scripts). */
export function closeDatabase(db: Db): void {
  db.$client.close();
}

export { schema };
