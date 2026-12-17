CREATE TABLE `contributions` (
	`edition` text NOT NULL,
	`topic` text NOT NULL,
	`task` text NOT NULL,
	`contributor` text NOT NULL,
	`answer` text NOT NULL,
	`method` text NOT NULL,
	`day` text NOT NULL,
	`daily_key` text NOT NULL,
	PRIMARY KEY(`edition`, `topic`, `task`, `contributor`)
);
--> statement-breakpoint
CREATE INDEX `daily_usage` ON `contributions` (`day`,`daily_key`);