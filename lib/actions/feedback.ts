"use server";

import { and, eq } from "drizzle-orm";

import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import {
  applyFeedbackLearning,
  buildPreferenceMeters,
  resetLearnedPreferences,
  submitFeedbackSchema,
  type PreferenceMeterView,
} from "@/lib/recommendations/feedback";
import {
  generateRecommendations,
  serializeExplanation,
} from "@/lib/recommendations";

import type { RecommendationDto } from "./recommendations";
import {
  loadAcceptedGamesForUser,
  loadExclusionContextForUser,
  loadLearnedPreferencesForUser,
  loadLibraryGamesForUser,
  loadUserPreferencesForUser,
  saveLearnedPreferencesForUser,
} from "./recommendations-data";

export type LearnedPreferenceView = PreferenceMeterView;

export async function submitRecommendationFeedbackAction(
  raw: unknown,
): Promise<
  | {
      ok: true;
      insight: string | null;
      recommendation: RecommendationDto | null;
      message: string;
    }
  | { ok: false; message: string }
> {
  try {
    const user = await requireUser();
    const parsed = submitFeedbackSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, message: "Invalid feedback." };
    }

    const { recommendationId, feedbackType, note, excludeGameIds } =
      parsed.data;
    const db = getDb();

    const historyRows = await db
      .select({
        id: schema.recommendationHistory.id,
        userId: schema.recommendationHistory.userId,
        gameId: schema.recommendationHistory.gameId,
        source: schema.recommendationHistory.source,
      })
      .from(schema.recommendationHistory)
      .where(eq(schema.recommendationHistory.id, recommendationId))
      .limit(1);

    const history = historyRows[0];
    if (!history || history.userId !== user.id) {
      return { ok: false, message: "Recommendation not found." };
    }
    const source = history.source ?? "questionnaire";

    const existingFeedback = await db
      .select({ id: schema.recommendationFeedback.id })
      .from(schema.recommendationFeedback)
      .where(eq(schema.recommendationFeedback.recommendationId, recommendationId))
      .limit(1);

    if (existingFeedback[0]) {
      return {
        ok: false,
        message: "Feedback was already recorded for this recommendation.",
      };
    }

    const games = await loadLibraryGamesForUser(user.id);
    const game = games.find((item) => item.id === history.gameId);
    if (!game) {
      return { ok: false, message: "Game not found in your library." };
    }

    const currentLearned = await loadLearnedPreferencesForUser(user.id);
    const applied = applyFeedbackLearning(
      currentLearned,
      feedbackType,
      {
        id: game.id,
        genres: game.genres,
        tags: game.tags,
        estimatedSessionMinutes: game.estimatedSessionMinutes,
        playtimeMinutes: game.playtimeMinutes,
      },
    );

    await db.insert(schema.recommendationFeedback).values({
      userId: user.id,
      gameId: history.gameId,
      recommendationId,
      feedbackType,
      note: note?.trim() ? note.trim() : null,
      metadata: {
        affectedGenres: game.genres.slice(0, 5),
        sessionExclude: applied.sessionExclude,
      },
    });

    await saveLearnedPreferencesForUser(user.id, applied.learned);

    if (applied.userGameStatus) {
      await db
        .update(schema.userGames)
        .set({
          status: applied.userGameStatus,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(schema.userGames.userId, user.id),
            eq(schema.userGames.gameId, history.gameId),
          ),
        );
    }

    if (applied.dismissHistory) {
      await db
        .update(schema.recommendationHistory)
        .set({ action: "dismissed", updatedAt: new Date() })
        .where(
          and(
            eq(schema.recommendationHistory.id, recommendationId),
            eq(schema.recommendationHistory.userId, user.id),
          ),
        );
    }

    const sessionExcluded = [...new Set([...excludeGameIds, history.gameId])];
    const preferences = await loadUserPreferencesForUser(user.id);
    const { excludedGameIds, recentlyRecommendedGameIds, history: shownHistory } =
      await loadExclusionContextForUser(user.id);

    const next = generateRecommendations(
      games,
      {
        preferences,
        excludedGameIds,
        recentlyRecommendedGameIds,
        sessionExcludedGameIds: sessionExcluded,
        history: shownHistory,
        learned: applied.learned,
        mode: source === "backlog" ? "backlog" : "default",
        strategy: source === "backlog" ? "BACKLOG" : undefined,
      },
      {
        limit: 1,
        strategy: source === "backlog" ? "BACKLOG" : undefined,
      },
    )[0];

    if (!next) {
      return {
        ok: true,
        insight: applied.insight,
        recommendation: null,
        message:
          "Noted 👍 No more matches right now — try broadening preferences.",
      };
    }

    const inserted = await db
      .insert(schema.recommendationHistory)
      .values({
        userId: user.id,
        gameId: next.game.id,
        score: next.score.toFixed(3),
        explanation: serializeExplanation(next.explanation, {
          strategy: next.strategy,
          scoring: {
            ...next.scoring,
            ...(source === "backlog"
              ? { playtimeAtShow: next.game.playtimeMinutes }
              : {}),
          },
        }),
        action: "shown",
        source,
      })
      .returning({ id: schema.recommendationHistory.id });

    return {
      ok: true,
      insight: applied.insight,
      recommendation: {
        id: next.game.id,
        historyId: inserted[0]!.id,
        gameId: next.game.id,
        name: next.game.name,
        steamAppId: next.game.steamAppId,
        coverUrl: next.game.coverUrl,
        genres: next.game.genres,
        rating: next.game.rating,
        playtimeMinutes: next.game.playtimeMinutes,
        score: next.score,
        explanation: next.explanation,
        action: "shown",
      },
      message: "Noted 👍 Let's try something else.",
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not save feedback right now." };
  }
}

export async function getLearnedPreferencesAction(): Promise<{
  preferences: LearnedPreferenceView[];
  difficultyPercent: number | null;
  sessionLengthPercent: number | null;
  multiplayerPercent: number | null;
  insight: string | null;
  hasAnySignals: boolean;
  hasResettableSignals: boolean;
}> {
  try {
    const user = await requireUser();
    const [learned, games, preferences, acceptedGames] = await Promise.all([
      loadLearnedPreferencesForUser(user.id),
      loadLibraryGamesForUser(user.id),
      loadUserPreferencesForUser(user.id),
      loadAcceptedGamesForUser(user.id),
    ]);

    return buildPreferenceMeters({
      preferences,
      games,
      learned,
      acceptedGames,
    });
  } catch {
    return {
      preferences: [],
      difficultyPercent: null,
      sessionLengthPercent: null,
      multiplayerPercent: null,
      insight: null,
      hasAnySignals: false,
      hasResettableSignals: false,
    };
  }
}

export async function resetLearnedPreferencesAction(): Promise<{
  ok: boolean;
  message?: string;
}> {
  try {
    const user = await requireUser();
    await saveLearnedPreferencesForUser(user.id, resetLearnedPreferences());
    return { ok: true };
  } catch {
    return { ok: false, message: "Could not reset learned preferences." };
  }
}
