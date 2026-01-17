CREATE TABLE `auctions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jersey_id` integer NOT NULL,
	`seller_id` integer NOT NULL,
	`starting_price` text NOT NULL,
	`current_price` text NOT NULL,
	`reserve_price` text,
	`buy_now_price` text,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`winner_id` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`jersey_id`) REFERENCES `jerseys`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`winner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auctions_jersey_id_unique` ON `auctions` (`jersey_id`);--> statement-breakpoint
CREATE TABLE `bids` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`auction_id` integer NOT NULL,
	`bidder_id` integer NOT NULL,
	`bid_amount` text NOT NULL,
	`bid_time` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`auction_id`) REFERENCES `auctions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bidder_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `clubs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`federation_id` integer NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `federations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`country` text NOT NULL,
	`email` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `federations_name_unique` ON `federations` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `federations_email_unique` ON `federations` (`email`);--> statement-breakpoint
CREATE TABLE `inspector_invitations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`federation_id` integer NOT NULL,
	`invited_by` integer NOT NULL,
	`token` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`invited_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inspector_invitations_token_unique` ON `inspector_invitations` (`token`);--> statement-breakpoint
CREATE TABLE `inspectors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`federation_id` integer NOT NULL,
	`certification_number` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inspectors_certification_number_unique` ON `inspectors` (`certification_number`);--> statement-breakpoint
CREATE TABLE `jersey_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jersey_id` integer NOT NULL,
	`match_id` integer NOT NULL,
	`inspector_id` integer NOT NULL,
	`certification_type` text NOT NULL,
	`minutes_played` integer,
	`evidence_photos` text,
	`notes` text,
	`certified_at` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`jersey_id`) REFERENCES `jerseys`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`inspector_id`) REFERENCES `inspectors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `jerseys` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`club_id` integer NOT NULL,
	`player_id` integer,
	`match_id` integer,
	`ivi` text NOT NULL,
	`jersey_number` integer NOT NULL,
	`jersey_type` text NOT NULL,
	`size` text NOT NULL,
	`status` text DEFAULT 'inventory' NOT NULL,
	`image_url` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jerseys_ivi_unique` ON `jerseys` (`ivi`);--> statement-breakpoint
CREATE TABLE `matches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`home_club_id` integer NOT NULL,
	`away_club_id` integer NOT NULL,
	`federation_id` integer NOT NULL,
	`match_date` text NOT NULL,
	`venue` text NOT NULL,
	`competition` text NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`home_club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`away_club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `nfc_tags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jersey_id` integer NOT NULL,
	`uid` text NOT NULL,
	`tag_type` text NOT NULL,
	`attached_at` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`last_counter` integer,
	`last_scanned_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`jersey_id`) REFERENCES `jerseys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nfc_tags_jersey_id_unique` ON `nfc_tags` (`jersey_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `nfc_tags_uid_unique` ON `nfc_tags` (`uid`);--> statement-breakpoint
CREATE TABLE `ownership_ledger` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jersey_id` integer NOT NULL,
	`previous_owner_id` integer,
	`new_owner_id` integer NOT NULL,
	`transfer_type` text NOT NULL,
	`transaction_id` integer,
	`transfer_date` text NOT NULL,
	`verification_hash` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`jersey_id`) REFERENCES `jerseys`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`previous_owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`new_owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`club_id` integer NOT NULL,
	`name` text NOT NULL,
	`jersey_number` integer NOT NULL,
	`position` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`auction_id` integer NOT NULL,
	`buyer_id` integer NOT NULL,
	`seller_id` integer NOT NULL,
	`amount` text NOT NULL,
	`payment_method` text,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`transaction_date` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`auction_id`) REFERENCES `auctions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`buyer_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `unica_hash_records` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`jersey_id` integer NOT NULL,
	`ivi` text NOT NULL,
	`uid` text NOT NULL,
	`history_snapshot` text NOT NULL,
	`hash_value` text NOT NULL,
	`hash_type` text NOT NULL,
	`verified_by_inspector_id` integer,
	`created_at` text NOT NULL,
	FOREIGN KEY (`jersey_id`) REFERENCES `jerseys`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`verified_by_inspector_id`) REFERENCES `inspectors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `unica_hash_records_hash_value_unique` ON `unica_hash_records` (`hash_value`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password` text NOT NULL,
	`role` text NOT NULL,
	`federation_id` integer,
	`club_id` integer,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`federation_id`) REFERENCES `federations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);