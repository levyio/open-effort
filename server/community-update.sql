CREATE TABLE `room_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`sent` integer NOT NULL,
	`actor` text NOT NULL,
	`role` text NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`reply` text,
	`hidden` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `room_time` ON `room_messages` (`room`,`sent`);--> statement-breakpoint
CREATE INDEX `author_time` ON `room_messages` (`actor`,`sent`);--> statement-breakpoint
CREATE TABLE `room_reports` (
	`message` text NOT NULL,
	`reporter` text NOT NULL,
	`sent` integer NOT NULL,
	PRIMARY KEY(`message`, `reporter`)
);
--> statement-breakpoint
ALTER TABLE `contributions` ADD `minutes` integer;--> statement-breakpoint
ALTER TABLE `contributions` ADD `tokens` integer;