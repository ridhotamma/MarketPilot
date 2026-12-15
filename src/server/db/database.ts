import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { SCHEMA } from './schema';

export type Db = Database;

/**
 * Open the SQLite database and ensure the schema exists.
 * Parent directories are created automatically for file-backed databases.
 */
/** Open the SQLite database and ensure the schema exists. */
export function openDatabase(databasePath = process.env.DATABASE_PATH || 'data/pasarpilot.sqlite'): Db {
  if (databasePath !== ':memory:') {
    mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });
  }
  const db = new Database(databasePath, { create: true });
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  if (databasePath !== ':memory:') {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // WAL is an optimization; some filesystems do not support it.
    }
  }
  db.exec(SCHEMA);
  return db;
}
