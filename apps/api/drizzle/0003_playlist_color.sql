CREATE TYPE "public"."playlist_color" AS ENUM('emerald', 'violet', 'blue', 'pink', 'amber', 'teal', 'red', 'neutral');
--> statement-breakpoint
ALTER TABLE "playlists" ADD COLUMN "color" "playlist_color" DEFAULT 'emerald' NOT NULL;
