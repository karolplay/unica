CREATE TABLE `scan_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nfc_tag_id` integer NOT NULL,
	`device` text NOT NULL,
	`app_version` text,
	`scanned_at` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`nfc_tag_id`) REFERENCES `nfc_tags`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `nfc_tags` ADD `scan_count` integer DEFAULT 0 NOT NULL;