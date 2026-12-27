ALTER TABLE "bookings" RENAME COLUMN "start_date" TO "start_at";--> statement-breakpoint
ALTER TABLE "bookings" RENAME COLUMN "end_date" TO "end_at";--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "start_at" SET DATA TYPE timestamp USING start_at::timestamp;--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "end_at" SET DATA TYPE timestamp USING end_at::timestamp;