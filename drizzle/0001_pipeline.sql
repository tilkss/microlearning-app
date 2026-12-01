CREATE TABLE `job_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`trigger` text NOT NULL,
	`status` text NOT NULL,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`cards_created` integer DEFAULT 0 NOT NULL,
	`log` text DEFAULT '[]' NOT NULL,
	`error` text
);
--> statement-breakpoint
ALTER TABLE `cards` ADD `image_url` text;--> statement-breakpoint
ALTER TABLE `source_items` ADD `licence` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `source_items` ADD `image_url` text;--> statement-breakpoint
ALTER TABLE `source_items` ADD `skip_reason` text;