-- Hand-edited: `reviews` and `review_log` were never written to before Phase 3,
-- so they are recreated instead of migrated (SQLite can't add NOT NULL columns
-- without defaults, and the generated copy referenced a not-yet-existing column).
DROP TABLE IF EXISTS `reviews`;--> statement-breakpoint
CREATE TABLE `reviews` (
	`question_id` integer PRIMARY KEY NOT NULL,
	`due` integer NOT NULL,
	`stability` real NOT NULL,
	`difficulty` real NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`lapses` integer DEFAULT 0 NOT NULL,
	`state` integer DEFAULT 0 NOT NULL,
	`scheduled_days` real DEFAULT 0 NOT NULL,
	`learning_steps` integer DEFAULT 0 NOT NULL,
	`last_review` integer,
	`fsrs_card` text NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reviews_due_idx` ON `reviews` (`due`);--> statement-breakpoint
DROP TABLE IF EXISTS `review_log`;--> statement-breakpoint
CREATE TABLE `review_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`rating` integer NOT NULL,
	`correct` integer NOT NULL,
	`selected_index` integer NOT NULL,
	`reviewed_at` integer NOT NULL,
	`client_id` text NOT NULL,
	`feed_date` text,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `review_log_question_idx` ON `review_log` (`question_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `review_log_client_id_idx` ON `review_log` (`client_id`);--> statement-breakpoint
CREATE INDEX `review_log_feed_date_idx` ON `review_log` (`feed_date`);
