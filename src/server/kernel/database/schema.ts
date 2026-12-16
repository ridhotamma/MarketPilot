import { sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Drizzle schema for MarketPilot's local SQLite database. */

export const reports = sqliteTable(
  'reports',
  {
    id: text('id').primaryKey(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    idea: text('idea').notNull(),
    categoryId: text('category_id').notNull(),
    categoryLabel: text('category_label').notNull(),
    city: text('city').notNull(),
    budget: integer('budget').notNull(),
    engine: text('engine', { enum: ['ai', 'local', 'hybrid'] }).notNull(),
    aiStatus: text('ai_status', { enum: ['ai', 'local', 'local-fallback'] }).notNull(),
    providerName: text('provider_name'),
    model: text('model'),
    overallScore: integer('overall_score').notNull(),
    overallLabel: text('overall_label').notNull(),
    recommendedPrice: integer('recommended_price').notNull(),
    directCostPerPortion: real('direct_cost_per_portion').notNull(),
    grossMarginPct: real('gross_margin_pct').notNull(),
    baseMonthlyProfit: real('base_monthly_profit').notNull(),
    topDistrict: text('top_district').notNull(),
    topDistrictScore: real('top_district_score').notNull(),
    briefJson: text('brief_json').notNull(),
    reportJson: text('report_json').notNull(),
  },
  (table) => [index('idx_reports_created_at').on(sql`${table.createdAt} desc`)],
);

export const httpCache = sqliteTable(
  'http_cache',
  {
    cacheKey: text('cache_key').primaryKey(),
    url: text('url').notNull(),
    status: integer('status').notNull(),
    body: text('body').notNull(),
    fetchedAt: integer('fetched_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
  },
  (table) => [index('idx_http_cache_expires_at').on(table.expiresAt)],
);

export const appMeta = sqliteTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type ReportRow = typeof reports.$inferSelect;
export type NewReportRow = typeof reports.$inferInsert;
export type HttpCacheRow = typeof httpCache.$inferSelect;
export type AppMetaRow = typeof appMeta.$inferSelect;
