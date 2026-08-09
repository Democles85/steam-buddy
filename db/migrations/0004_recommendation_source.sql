CREATE TYPE "public"."recommendation_source" AS ENUM('questionnaire', 'backlog');--> statement-breakpoint
ALTER TABLE "recommendation_history" ADD COLUMN "source" "recommendation_source" DEFAULT 'questionnaire' NOT NULL;--> statement-breakpoint
-- Backfill backlog picks that already stored strategy in explanation JSON.
UPDATE "recommendation_history"
SET "source" = 'backlog'
WHERE "explanation" LIKE '%"strategy":"BACKLOG"%';
