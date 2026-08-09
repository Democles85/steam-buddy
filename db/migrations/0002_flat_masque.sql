CREATE TYPE "public"."recommendation_feedback_type" AS ENUM('ALREADY_PLAYED', 'COMPLETED', 'NOT_INTERESTED', 'GENRE_DISLIKE', 'TOO_LONG', 'TOO_DIFFICULT', 'NOT_IN_MOOD', 'TRIED_BEFORE', 'OTHER', 'LIKED', 'PLAYED', 'SAVED');--> statement-breakpoint
CREATE TYPE "public"."user_game_status" AS ENUM('UNPLAYED', 'PLAYING', 'COMPLETED', 'ABANDONED', 'NOT_INTERESTED');--> statement-breakpoint
CREATE TABLE "recommendation_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"recommendation_id" uuid NOT NULL,
	"feedback_type" "recommendation_feedback_type" NOT NULL,
	"note" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recommendation_feedback_recommendation_uidx" UNIQUE("recommendation_id")
);
--> statement-breakpoint
CREATE TABLE "user_learned_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"signals" jsonb DEFAULT '{"genreWeights":{},"difficultyPreference":0,"sessionLengthBias":0,"gameSignals":{}}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_learned_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "user_games" ADD COLUMN "status" "user_game_status" DEFAULT 'UNPLAYED' NOT NULL;--> statement-breakpoint
ALTER TABLE "recommendation_feedback" ADD CONSTRAINT "recommendation_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_feedback" ADD CONSTRAINT "recommendation_feedback_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_feedback" ADD CONSTRAINT "recommendation_feedback_recommendation_id_recommendation_history_id_fk" FOREIGN KEY ("recommendation_id") REFERENCES "public"."recommendation_history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_learned_preferences" ADD CONSTRAINT "user_learned_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;