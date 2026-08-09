"use server";

import { and, asc, desc, eq, gte } from "drizzle-orm";

import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { enrichLibraryMetadata } from "@/lib/igdb/cache";
import { questionnaireSchema } from "@/lib/preferences/schema";
import {
  generateRecommendations,
  parseExplanation,
  serializeExplanation,
  type RecommendationExplanation,
  type UserPreferences,
} from "@/lib/recommendations";

import {
  applyFeedbackLearning,
  type RecommendationFeedbackType,
} from "@/lib/recommendations/feedback";

import {
  loadExclusionContextForUser,
  loadLearnedPreferencesForUser,
  loadLibraryGamesForUser,
  saveLearnedPreferencesForUser,
} from "./recommendations-data";

export type RecommendationDto = {
  id: string;
  historyId: string;
  gameId: string;
  name: string;
  steamAppId: number;
  coverUrl: string | null;
  genres: string[];
  rating: number | null;
  playtimeMinutes: number;
  score: number;
  explanation: RecommendationExplanation;
  action: "shown" | "saved" | "dismissed" | "played";
};

export async function generateRecommendationsAction(
  raw: unknown,
): Promise<{ ok: true; recommendations: RecommendationDto[] } | { ok: false; message: string }> {
  try {
    const user = await requireUser();
    const parsed = questionnaireSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, message: "Please complete the questionnaire." };
    }

    const preferences: UserPreferences = parsed.data;
    const db = getDb();

    await db
      .insert(schema.userPreferences)
      .values({
        userId: user.id,
        mood: preferences.mood,
        sessionLength: preferences.sessionLength,
        multiplayer: preferences.multiplayer,
        genres: preferences.genres,
        surpriseMe: preferences.surpriseMe,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.userPreferences.userId,
        set: {
          mood: preferences.mood,
          sessionLength: preferences.sessionLength,
          multiplayer: preferences.multiplayer,
          genres: preferences.genres,
          surpriseMe: preferences.surpriseMe,
          updatedAt: new Date(),
        },
      });

    await enrichLibraryMetadata(user.id, 25).catch(() => 0);

    const games = await loadLibraryGamesForUser(user.id);
    if (games.length === 0) {
      return {
        ok: false,
        message: "Your library is empty. Import your Steam games first.",
      };
    }

    const [{ excludedGameIds, recentlyRecommendedGameIds, history }, learned] =
      await Promise.all([
        loadExclusionContextForUser(user.id),
        loadLearnedPreferencesForUser(user.id),
      ]);

    const scored = generateRecommendations(games, {
      preferences,
      excludedGameIds,
      recentlyRecommendedGameIds,
      history,
      learned,
    });

    if (scored.length === 0) {
      return {
        ok: false,
        message:
          "No games matched your filters. Try broadening your preferences or clearing dismissals.",
      };
    }

    const historyRows = await db
      .insert(schema.recommendationHistory)
      .values(
        scored.map((rec) => ({
          userId: user.id,
          gameId: rec.game.id,
          score: rec.score.toFixed(3),
          explanation: serializeExplanation(rec.explanation, {
            strategy: rec.strategy,
            scoring: rec.scoring,
          }),
          action: "shown" as const,
          source: "questionnaire" as const,
        })),
      )
      .returning({
        id: schema.recommendationHistory.id,
        gameId: schema.recommendationHistory.gameId,
      });

    const historyByGame = new Map(historyRows.map((row) => [row.gameId, row.id]));

    return {
      ok: true,
      recommendations: scored.map((rec, index) => ({
        id: rec.game.id,
        historyId:
          historyByGame.get(rec.game.id) ?? historyRows[index]?.id ?? "",
        gameId: rec.game.id,
        name: rec.game.name,
        steamAppId: rec.game.steamAppId,
        coverUrl: rec.game.coverUrl,
        genres: rec.game.genres,
        rating: rec.game.rating,
        playtimeMinutes: rec.game.playtimeMinutes,
        score: rec.score,
        explanation: rec.explanation,
        action: "shown" as const,
      })),
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not generate recommendations right now." };
  }
}

export async function updateRecommendationAction(input: {
  historyId: string;
  action: "shown" | "saved" | "dismissed" | "played";
}): Promise<{ ok: boolean; message?: string }> {
  try {
    const user = await requireUser();
    const db = getDb();

    const updated = await db
      .update(schema.recommendationHistory)
      .set({ action: input.action, updatedAt: new Date() })
      .where(
        and(
          eq(schema.recommendationHistory.id, input.historyId),
          eq(schema.recommendationHistory.userId, user.id),
        ),
      )
      .returning({
        id: schema.recommendationHistory.id,
        gameId: schema.recommendationHistory.gameId,
      });

    if (!updated[0]) {
      return { ok: false, message: "Recommendation not found." };
    }

    // Fold acceptances into learned taste so settings meters / scoring update.
    if (input.action === "saved" || input.action === "played") {
      const feedbackType: RecommendationFeedbackType =
        input.action === "saved" ? "SAVED" : "PLAYED";
      const games = await loadLibraryGamesForUser(user.id);
      const game = games.find((item) => item.id === updated[0]!.gameId);
      if (game) {
        const current = await loadLearnedPreferencesForUser(user.id);
        const applied = applyFeedbackLearning(current, feedbackType, {
          id: game.id,
          genres: game.genres,
          tags: game.tags,
          estimatedSessionMinutes: game.estimatedSessionMinutes,
          playtimeMinutes: game.playtimeMinutes,
        });
        await saveLearnedPreferencesForUser(user.id, applied.learned);
      }
    }

    return { ok: true };
  } catch {
    return { ok: false, message: "Could not update recommendation." };
  }
}

function mapRecommendationRow(row: {
  historyId: string;
  gameId: string;
  name: string;
  steamAppId: number;
  coverUrl: string | null;
  rating: string | null;
  playtimeMinutes: number | null;
  score: string;
  explanation: string;
  action?: "shown" | "saved" | "dismissed" | "played";
  genres?: string[];
}): RecommendationDto {
  return {
    id: row.gameId,
    historyId: row.historyId,
    gameId: row.gameId,
    name: row.name,
    steamAppId: row.steamAppId,
    coverUrl: row.coverUrl,
    genres: row.genres ?? [],
    rating: row.rating ? Number(row.rating) : null,
    playtimeMinutes: row.playtimeMinutes ?? 0,
    score: Number(row.score),
    explanation: parseExplanation(row.explanation),
    action: row.action ?? "shown",
  };
}

export async function getLatestRecommendationAction(): Promise<RecommendationDto | null> {
  try {
    const user = await requireUser();
    const db = getDb();

    // Questionnaire channel only — backlog challenges must not overwrite this.
    // Prefer the top-scoring pick from the most recent questionnaire batch.
    const latestBatch = await db
      .select({
        createdAt: schema.recommendationHistory.createdAt,
      })
      .from(schema.recommendationHistory)
      .where(
        and(
          eq(schema.recommendationHistory.userId, user.id),
          eq(schema.recommendationHistory.source, "questionnaire"),
        ),
      )
      .orderBy(desc(schema.recommendationHistory.createdAt))
      .limit(1);

    const latestCreatedAt = latestBatch[0]?.createdAt;
    if (!latestCreatedAt) return null;

    const batchStart = new Date(latestCreatedAt.getTime() - 5_000);

    const rows = await db
      .select({
        historyId: schema.recommendationHistory.id,
        gameId: schema.games.id,
        name: schema.games.name,
        steamAppId: schema.games.steamAppId,
        coverUrl: schema.games.coverUrl,
        rating: schema.games.rating,
        playtimeMinutes: schema.userGames.playtimeMinutes,
        score: schema.recommendationHistory.score,
        explanation: schema.recommendationHistory.explanation,
        action: schema.recommendationHistory.action,
      })
      .from(schema.recommendationHistory)
      .innerJoin(
        schema.games,
        eq(schema.recommendationHistory.gameId, schema.games.id),
      )
      .leftJoin(
        schema.userGames,
        and(
          eq(schema.userGames.gameId, schema.games.id),
          eq(schema.userGames.userId, user.id),
        ),
      )
      .where(
        and(
          eq(schema.recommendationHistory.userId, user.id),
          eq(schema.recommendationHistory.source, "questionnaire"),
          gte(schema.recommendationHistory.createdAt, batchStart),
        ),
      )
      .orderBy(
        desc(schema.recommendationHistory.score),
        desc(schema.recommendationHistory.createdAt),
        asc(schema.games.name),
      )
      .limit(1);

    const row = rows[0];
    return row ? mapRecommendationRow(row) : null;
  } catch {
    return null;
  }
}

export async function getSavedRecommendationsAction(): Promise<RecommendationDto[]> {
  try {
    const user = await requireUser();
    const db = getDb();

    const rows = await db
      .select({
        historyId: schema.recommendationHistory.id,
        gameId: schema.games.id,
        name: schema.games.name,
        steamAppId: schema.games.steamAppId,
        coverUrl: schema.games.coverUrl,
        rating: schema.games.rating,
        playtimeMinutes: schema.userGames.playtimeMinutes,
        score: schema.recommendationHistory.score,
        explanation: schema.recommendationHistory.explanation,
        action: schema.recommendationHistory.action,
      })
      .from(schema.recommendationHistory)
      .innerJoin(
        schema.games,
        eq(schema.recommendationHistory.gameId, schema.games.id),
      )
      .leftJoin(
        schema.userGames,
        and(
          eq(schema.userGames.gameId, schema.games.id),
          eq(schema.userGames.userId, user.id),
        ),
      )
      .where(
        and(
          eq(schema.recommendationHistory.userId, user.id),
          eq(schema.recommendationHistory.action, "saved"),
        ),
      )
      .orderBy(desc(schema.recommendationHistory.updatedAt));

    return rows.map((row) => mapRecommendationRow({ ...row, action: "saved" }));
  } catch {
    return [];
  }
}

export async function getHiddenRecommendationsAction(): Promise<RecommendationDto[]> {
  try {
    const user = await requireUser();
    const db = getDb();

    const rows = await db
      .select({
        historyId: schema.recommendationHistory.id,
        gameId: schema.games.id,
        name: schema.games.name,
        steamAppId: schema.games.steamAppId,
        coverUrl: schema.games.coverUrl,
        rating: schema.games.rating,
        playtimeMinutes: schema.userGames.playtimeMinutes,
        score: schema.recommendationHistory.score,
        explanation: schema.recommendationHistory.explanation,
        action: schema.recommendationHistory.action,
      })
      .from(schema.recommendationHistory)
      .innerJoin(
        schema.games,
        eq(schema.recommendationHistory.gameId, schema.games.id),
      )
      .leftJoin(
        schema.userGames,
        and(
          eq(schema.userGames.gameId, schema.games.id),
          eq(schema.userGames.userId, user.id),
        ),
      )
      .where(
        and(
          eq(schema.recommendationHistory.userId, user.id),
          eq(schema.recommendationHistory.action, "dismissed"),
        ),
      )
      .orderBy(desc(schema.recommendationHistory.updatedAt));

    // One row per game — keep the most recently dismissed entry.
    const seen = new Set<string>();
    const unique: RecommendationDto[] = [];
    for (const row of rows) {
      if (seen.has(row.gameId)) continue;
      seen.add(row.gameId);
      unique.push(mapRecommendationRow({ ...row, action: "dismissed" }));
    }
    return unique;
  } catch {
    return [];
  }
}

export async function restoreHiddenGameAction(input: {
  historyId: string;
}): Promise<{ ok: boolean; message?: string }> {
  return updateRecommendationAction({
    historyId: input.historyId,
    action: "shown",
  });
}

export async function clearHiddenGamesAction(): Promise<{
  ok: boolean;
  restored?: number;
  message?: string;
}> {
  try {
    const user = await requireUser();
    const db = getDb();

    const updated = await db
      .update(schema.recommendationHistory)
      .set({ action: "shown", updatedAt: new Date() })
      .where(
        and(
          eq(schema.recommendationHistory.userId, user.id),
          eq(schema.recommendationHistory.action, "dismissed"),
        ),
      )
      .returning({ id: schema.recommendationHistory.id });

    return { ok: true, restored: updated.length };
  } catch {
    return { ok: false, message: "Could not restore hidden games." };
  }
}
