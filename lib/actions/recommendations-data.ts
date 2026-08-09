import { and, desc, eq, inArray } from "drizzle-orm";

import { getDb, schema } from "@/db";
import {
  emptyLearnedPreferences,
  pruneExpiredTemporarySignals,
  type LearnedPreferences,
} from "@/lib/recommendations/feedback";
import type { GameInput, UserPreferences } from "@/lib/recommendations";

function asLearned(raw: unknown): LearnedPreferences {
  if (!raw || typeof raw !== "object") return emptyLearnedPreferences();
  const value = raw as Partial<LearnedPreferences>;
  const empty = emptyLearnedPreferences();
  return {
    version: value.version === 2 ? 2 : value.profile ? 2 : 1,
    genreWeights: value.genreWeights ?? {},
    difficultyPreference: value.difficultyPreference ?? 0,
    sessionLengthBias: value.sessionLengthBias ?? 0,
    gameSignals: value.gameSignals ?? {},
    profile: value.profile
      ? {
          genres: value.profile.genres ?? {},
          tags: value.profile.tags ?? {},
          difficulty: value.profile.difficulty ?? empty.profile!.difficulty,
          gameLength: value.profile.gameLength ?? empty.profile!.gameLength,
          multiplayer: value.profile.multiplayer ?? empty.profile!.multiplayer,
        }
      : empty.profile,
  };
}

export async function loadLibraryGamesForUser(
  userId: string,
): Promise<GameInput[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.games.id,
      name: schema.games.name,
      rating: schema.games.rating,
      playtimeMinutes: schema.userGames.playtimeMinutes,
      lastPlayedAt: schema.userGames.lastPlayedAt,
      addedAt: schema.userGames.createdAt,
      status: schema.userGames.status,
      isMultiplayer: schema.games.isMultiplayer,
      estimatedSessionMinutes: schema.games.estimatedSessionMinutes,
      coverUrl: schema.games.coverUrl,
      steamAppId: schema.games.steamAppId,
      releaseDate: schema.games.releaseDate,
    })
    .from(schema.userGames)
    .innerJoin(schema.games, eq(schema.userGames.gameId, schema.games.id))
    .where(eq(schema.userGames.userId, userId));

  const gameIds = rows.map((row) => row.id);
  const genreMap = new Map<string, string[]>();
  const tagMap = new Map<string, string[]>();

  if (gameIds.length > 0) {
    const genres = await db
      .select({
        gameId: schema.gameGenres.gameId,
        slug: schema.genres.slug,
      })
      .from(schema.gameGenres)
      .innerJoin(schema.genres, eq(schema.gameGenres.genreId, schema.genres.id))
      .where(inArray(schema.gameGenres.gameId, gameIds));

    for (const genre of genres) {
      const list = genreMap.get(genre.gameId) ?? [];
      list.push(genre.slug);
      genreMap.set(genre.gameId, list);
    }

    const tags = await db
      .select({
        gameId: schema.gameTags.gameId,
        slug: schema.tags.slug,
      })
      .from(schema.gameTags)
      .innerJoin(schema.tags, eq(schema.gameTags.tagId, schema.tags.id))
      .where(inArray(schema.gameTags.gameId, gameIds));

    for (const tag of tags) {
      const list = tagMap.get(tag.gameId) ?? [];
      list.push(tag.slug);
      tagMap.set(tag.gameId, list);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    genres: genreMap.get(row.id) ?? [],
    tags: tagMap.get(row.id) ?? [],
    rating: row.rating ? Number(row.rating) : null,
    playtimeMinutes: row.playtimeMinutes,
    lastPlayedAt: row.lastPlayedAt,
    addedAt: row.addedAt,
    status: row.status,
    isMultiplayer: row.isMultiplayer,
    estimatedSessionMinutes: row.estimatedSessionMinutes,
    coverUrl: row.coverUrl,
    steamAppId: row.steamAppId,
    releaseDate: row.releaseDate,
  }));
}

export async function loadLearnedPreferencesForUser(
  userId: string,
): Promise<LearnedPreferences> {
  const db = getDb();
  const rows = await db
    .select({ signals: schema.userLearnedPreferences.signals })
    .from(schema.userLearnedPreferences)
    .where(eq(schema.userLearnedPreferences.userId, userId))
    .limit(1);
  return pruneExpiredTemporarySignals(asLearned(rows[0]?.signals));
}

export async function saveLearnedPreferencesForUser(
  userId: string,
  learned: LearnedPreferences,
): Promise<void> {
  const db = getDb();
  await db
    .insert(schema.userLearnedPreferences)
    .values({
      userId,
      signals: learned,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.userLearnedPreferences.userId,
      set: {
        signals: learned,
        updatedAt: new Date(),
      },
    });
}

export async function loadUserPreferencesForUser(
  userId: string,
): Promise<UserPreferences> {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.userPreferences)
    .where(eq(schema.userPreferences.userId, userId))
    .limit(1);
  const row = rows[0];
  if (!row) {
    return {
      mood: "any",
      sessionLength: "any",
      multiplayer: "either",
      genres: [],
      surpriseMe: false,
    };
  }
  return {
    mood: row.mood,
    sessionLength: row.sessionLength,
    multiplayer: row.multiplayer,
    genres: row.genres ?? [],
    surpriseMe: row.surpriseMe,
  };
}

/** Games the user saved or marked played from recommendation history. */
export async function loadAcceptedGamesForUser(
  userId: string,
): Promise<GameInput[]> {
  const db = getDb();
  const rows = await db
    .select({ gameId: schema.recommendationHistory.gameId })
    .from(schema.recommendationHistory)
    .where(
      and(
        eq(schema.recommendationHistory.userId, userId),
        inArray(schema.recommendationHistory.action, ["saved", "played"]),
      ),
    )
    .limit(200);

  const ids = [...new Set(rows.map((row) => row.gameId))];
  if (ids.length === 0) return [];

  const library = await loadLibraryGamesForUser(userId);
  const byId = new Map(library.map((game) => [game.id, game]));
  return ids
    .map((id) => byId.get(id))
    .filter((game): game is GameInput => Boolean(game));
}

export async function loadExclusionContextForUser(userId: string): Promise<{
  excludedGameIds: string[];
  recentlyRecommendedGameIds: string[];
  history: Array<{ gameId: string; shownAt: Date }>;
}> {
  const db = getDb();

  const dismissed = await db
    .select({ gameId: schema.recommendationHistory.gameId })
    .from(schema.recommendationHistory)
    .where(
      and(
        eq(schema.recommendationHistory.userId, userId),
        eq(schema.recommendationHistory.action, "dismissed"),
      ),
    );

  const historyRows = await db
    .select({
      gameId: schema.recommendationHistory.gameId,
      createdAt: schema.recommendationHistory.createdAt,
    })
    .from(schema.recommendationHistory)
    .where(eq(schema.recommendationHistory.userId, userId))
    .orderBy(desc(schema.recommendationHistory.createdAt))
    .limit(400);

  const excludedGameIds = [...new Set(dismissed.map((row) => row.gameId))];

  const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const recentlyRecommendedGameIds = historyRows
    .filter((row) => row.createdAt.getTime() >= fourteenDaysAgo)
    .map((row) => row.gameId);

  const history = historyRows.map((row) => ({
    gameId: row.gameId,
    shownAt: row.createdAt,
  }));

  return { excludedGameIds, recentlyRecommendedGameIds, history };
}
