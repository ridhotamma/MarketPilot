ALTER TABLE `reports` RENAME COLUMN "city" TO "location";--> statement-breakpoint
ALTER TABLE `reports` RENAME COLUMN "direct_cost_per_portion" TO "direct_cost_per_unit";--> statement-breakpoint
ALTER TABLE `reports` RENAME COLUMN "top_district" TO "top_area";--> statement-breakpoint
ALTER TABLE `reports` RENAME COLUMN "top_district_score" TO "top_area_score";