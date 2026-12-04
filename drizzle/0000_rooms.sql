CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`guest` text,
	`revision` integer NOT NULL,
	`data` text NOT NULL
);
