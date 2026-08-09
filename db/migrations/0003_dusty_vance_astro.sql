CREATE TABLE "user_personality_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"previous_primary_archetype" text,
	"last_primary_archetype" text,
	"share_id" text,
	"sharing_enabled" boolean DEFAULT false NOT NULL,
	"share_snapshot" jsonb,
	"calculated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_personality_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "user_personality_profiles_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
ALTER TABLE "user_personality_profiles" ADD CONSTRAINT "user_personality_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;