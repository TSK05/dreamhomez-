CREATE TABLE `alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`updated` text NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `enquiries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `followups` (
	`id` text PRIMARY KEY NOT NULL,
	`stage` text NOT NULL,
	`visit` text NOT NULL,
	`notes` text NOT NULL,
	`items` text NOT NULL,
	`revision` text NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `enquiries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `mail_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`cipher` text NOT NULL,
	`sender` text NOT NULL
);
