import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export type Db = Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  idea TEXT NOT NULL,
  category_id TEXT NOT NULL,
  category_label TEXT NOT NULL,
  city TEXT NOT NULL,
  budget INTEGER NOT NULL,
  engine TEXT NOT NULL,
  ai_status TEXT NOT NULL,
  provider_name TEXT,
  model TEXT,
  overall_score INTEGER NOT NULL,
  overall_label TEXT NOT NULL,
  recommended_price INTEGER NOT NULL,
  direct_cost_per_portion REAL NOT NULL,
  gross_margin_pct REAL NOT NULL,
  base_monthly_profit REAL NOT NULL,
  top_district TEXT NOT NULL,
  top_district_score REAL NOT NULL,
  brief_json TEXT NOT NULL,
  report_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports (created_at DESC);

CREATE TABLE IF NOT EXISTS http_cache (
  cache_key TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  status INTEGER NOT NULL,
  body TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_http_cache_expires_at ON http_cache (expires_at);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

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
