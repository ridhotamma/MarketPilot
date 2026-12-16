/**
 * Apply pending Drizzle migrations to the configured SQLite database.
 * Runtime also applies migrations automatically in openDatabase().
 */
import { closeDatabase, openDatabase } from '~/server/kernel/database';

const target = process.env.DATABASE_PATH || 'data/marketpilot.sqlite';
const db = openDatabase(target);
closeDatabase(db);
console.log(`[MarketPilot] Migrations applied to ${target}`);
