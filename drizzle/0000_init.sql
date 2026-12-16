CREATE TABLE IF NOT EXISTS `app_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `http_cache` (
	`cache_key` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`status` integer NOT NULL,
	`body` text NOT NULL,
	`fetched_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_http_cache_expires_at` ON `http_cache` (`expires_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`idea` text NOT NULL,
	`category_id` text NOT NULL,
	`category_label` text NOT NULL,
	`city` text NOT NULL,
	`budget` integer NOT NULL,
	`engine` text NOT NULL,
	`ai_status` text NOT NULL,
	`provider_name` text,
	`model` text,
	`overall_score` integer NOT NULL,
	`overall_label` text NOT NULL,
	`recommended_price` integer NOT NULL,
	`direct_cost_per_portion` real NOT NULL,
	`gross_margin_pct` real NOT NULL,
	`base_monthly_profit` real NOT NULL,
	`top_district` text NOT NULL,
	`top_district_score` real NOT NULL,
	`brief_json` text NOT NULL,
	`report_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_reports_created_at` ON `reports` ("created_at" desc);