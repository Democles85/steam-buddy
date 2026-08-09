import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const recommendationActionEnum = pgEnum("recommendation_action", [
  "shown",
  "saved",
  "dismissed",
  "played",
]);

/** Keeps questionnaire picks and backlog challenges on separate surfaces. */
export const recommendationSourceEnum = pgEnum("recommendation_source", [
  "questionnaire",
  "backlog",
]);

export const moodEnum = pgEnum("mood", [
  "relaxing",
  "challenging",
  "story",
  "addictive",
  "any",
]);

export const sessionLengthEnum = pgEnum("session_length", [
  "under_30",
  "30_60",
  "60_120",
  "over_120",
  "any",
]);

export const multiplayerPrefEnum = pgEnum("multiplayer_pref", [
  "single",
  "multi",
  "either",
]);

export const userGameStatusEnum = pgEnum("user_game_status", [
  "UNPLAYED",
  "PLAYING",
  "COMPLETED",
  "ABANDONED",
  "NOT_INTERESTED",
]);

export const recommendationFeedbackTypeEnum = pgEnum(
  "recommendation_feedback_type",
  [
    "ALREADY_PLAYED",
    "COMPLETED",
    "NOT_INTERESTED",
    "GENRE_DISLIKE",
    "TOO_LONG",
    "TOO_DIFFICULT",
    "NOT_IN_MOOD",
    "TRIED_BEFORE",
    "OTHER",
    "LIKED",
    "PLAYED",
    "SAVED",
  ],
);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  steamId: text("steam_id").notNull().unique(),
  personaName: text("persona_name"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const games = pgTable("games", {
  id: uuid("id").defaultRandom().primaryKey(),
  steamAppId: integer("steam_app_id").notNull().unique(),
  name: text("name").notNull(),
  igdbId: integer("igdb_id"),
  coverUrl: text("cover_url"),
  description: text("description"),
  releaseDate: timestamp("release_date", { withTimezone: true }),
  rating: numeric("rating", { precision: 5, scale: 2 }),
  isMultiplayer: boolean("is_multiplayer"),
  estimatedSessionMinutes: integer("estimated_session_minutes"),
  metadataFetchedAt: timestamp("metadata_fetched_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const genres = pgTable("genres", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const gameGenres = pgTable(
  "game_genres",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.gameId, table.genreId] })],
);

export const gameTags = pgTable(
  "game_tags",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.gameId, table.tagId] })],
);

export const userGames = pgTable(
  "user_games",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    playtimeMinutes: integer("playtime_minutes").notNull().default(0),
    lastPlayedAt: timestamp("last_played_at", { withTimezone: true }),
    status: userGameStatusEnum("status").notNull().default("UNPLAYED"),
    lastImportedAt: timestamp("last_imported_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("user_games_user_game_uidx").on(table.userId, table.gameId),
  ],
);

export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  mood: moodEnum("mood").notNull().default("any"),
  sessionLength: sessionLengthEnum("session_length").notNull().default("any"),
  multiplayer: multiplayerPrefEnum("multiplayer").notNull().default("either"),
  genres: jsonb("genres").$type<string[]>().notNull().default([]),
  surpriseMe: boolean("surprise_me").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const recommendationHistory = pgTable("recommendation_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  gameId: uuid("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  score: numeric("score", { precision: 8, scale: 3 }).notNull(),
  explanation: text("explanation").notNull(),
  action: recommendationActionEnum("action").notNull().default("shown"),
  source: recommendationSourceEnum("source")
    .notNull()
    .default("questionnaire"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type LearnedPreferencesJson = {
  genreWeights: Record<string, number>;
  difficultyPreference: number;
  sessionLengthBias: number;
  gameSignals: Record<
    string,
    { weight: number; temporaryUntil: string | null }
  >;
};

export const userLearnedPreferences = pgTable("user_learned_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  signals: jsonb("signals")
    .$type<LearnedPreferencesJson>()
    .notNull()
    .default({
      genreWeights: {},
      difficultyPreference: 0,
      sessionLengthBias: 0,
      gameSignals: {},
    }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const recommendationFeedback = pgTable(
  "recommendation_feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    recommendationId: uuid("recommendation_id")
      .notNull()
      .references(() => recommendationHistory.id, { onDelete: "cascade" }),
    feedbackType: recommendationFeedbackTypeEnum("feedback_type").notNull(),
    note: text("note"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("recommendation_feedback_recommendation_uidx").on(
      table.recommendationId,
    ),
  ],
);

export type PersonalityShareSnapshot = {
  primaryName: string;
  primaryEmoji: string;
  tagline: string;
  topTraits: Array<{ label: string; percent: number }>;
  hoursPlayed: number;
  gamesPlayed: number;
  confidenceLabel: "Low" | "Medium" | "High";
};

export const userPersonalityProfiles = pgTable("user_personality_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  previousPrimaryArchetype: text("previous_primary_archetype"),
  lastPrimaryArchetype: text("last_primary_archetype"),
  shareId: text("share_id").unique(),
  sharingEnabled: boolean("sharing_enabled").notNull().default(false),
  shareSnapshot: jsonb("share_snapshot").$type<PersonalityShareSnapshot | null>(),
  calculatedAt: timestamp("calculated_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  sessions: many(sessions),
  userGames: many(userGames),
  preferences: one(userPreferences),
  learnedPreferences: one(userLearnedPreferences),
  personalityProfile: one(userPersonalityProfiles),
  recommendations: many(recommendationHistory),
  recommendationFeedback: many(recommendationFeedback),
}));

export const gamesRelations = relations(games, ({ many }) => ({
  genres: many(gameGenres),
  tags: many(gameTags),
  owners: many(userGames),
}));

export const userGamesRelations = relations(userGames, ({ one }) => ({
  user: one(users, { fields: [userGames.userId], references: [users.id] }),
  game: one(games, { fields: [userGames.gameId], references: [games.id] }),
}));
