"use server";

import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { calculateBacklogReport } from "@/lib/backlog/calculate";
import { classifyGame } from "@/lib/backlog/classify";
import { backlogHealthConfig } from "@/lib/backlog/config";
import { toBacklogGameInput } from "@/lib/backlog/map";
import {
  toBacklogGameDto,
  type BacklogGameDto,
} from "@/lib/backlog/serialize";
import type { BacklogReport } from "@/lib/backlog/types";
import { enrichLibraryMetadata } from "@/lib/igdb/cache";
import {
  applyFeedbackLearning,
  evaluateStickyBacklogPick,
  extractPlaytimeAtShow,
  generateRecommendations,
  parseExplanation,
  serializeExplanation,
} from "@/lib/recommendations";
import { isHardExcludedByLearned } from "@/lib/recommendations/feedback";

import type { RecommendationDto } from "./recommendations";
import {
  loadExclusionContextForUser,
  loadLearnedPreferencesForUser,
  loadLibraryGamesForUser,
  loadUserPreferencesForUser,
  saveLearnedPreferencesForUser,
} from "./recommendations-data";

export type BacklogHealthDto = {
  stats: BacklogReport["stats"];
  health: BacklogReport["health"];
  summary: string;
  breakdown: BacklogReport["breakdown"];
  age: BacklogReport["age"];
  timeEstimate: BacklogReport["timeEstimate"];
  /** Full library for instant client-side filtering. */
  games: BacklogGameDto[];
  /** Trend omitted until historical snapshots exist. */
  trendAvailable: false;
  config: {
    unplayedThresholdMinutes: number;
    abandonedAfterDays: number;
    lowPlaytimeThresholdMinutes: number;
  };
};

const markStatusSchema = z.object({
  gameId: z.string().uuid(),
  status: z.enum(["NOT_INTERESTED", "COMPLETED", "PLAYING", "UNPLAYED"]),
});

function serializeReport(
  report: BacklogReport,
  games: BacklogGameDto[],
): BacklogHealthDto {
  return {
    stats: report.stats,
    health: report.health,
    summary: report.summary,
    breakdown: report.breakdown,
    age: report.age,
    timeEstimate: report.timeEstimate,
    games,
    trendAvailable: false,
    config: {
      unplayedThresholdMinutes: backlogHealthConfig.unplayedThresholdMinutes,
      abandonedAfterDays: backlogHealthConfig.abandonedAfterDays,
      lowPlaytimeThresholdMinutes:
        backlogHealthConfig.lowPlaytimeThresholdMinutes,
    },
  };
}

function challengeMessage(name: string, minutes = 30): string {
  return `Play ${name} for at least ${minutes} minutes. You don't have to finish it — just give it another shot.`;
}

export async function getBacklogHealthAction(): Promise<
  | { ok: true; data: BacklogHealthDto }
  | { ok: false; message: string }
> {
  try {
    const user = await requireUser();
    await enrichLibraryMetadata(user.id, 20).catch(() => 0);

    const games = await loadLibraryGamesForUser(user.id);
    const backlogGames = games.map(toBacklogGameInput);
    const report = calculateBacklogReport(backlogGames);

    return {
      ok: true,
      data: serializeReport(report, backlogGames.map(toBacklogGameDto)),
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not load backlog health." };
  }
}

async function loadStickyBacklogRecommendation(
  userId: string,
): Promise<RecommendationDto | null> {
  const db = getDb();
  const [games, learned] = await Promise.all([
    loadLibraryGamesForUser(userId),
    loadLearnedPreferencesForUser(userId),
  ]);
  const gamesById = new Map(games.map((game) => [game.id, game]));

  const rows = await db
    .select({
      historyId: schema.recommendationHistory.id,
      gameId: schema.recommendationHistory.gameId,
      score: schema.recommendationHistory.score,
      explanation: schema.recommendationHistory.explanation,
      action: schema.recommendationHistory.action,
      createdAt: schema.recommendationHistory.createdAt,
    })
    .from(schema.recommendationHistory)
    .where(
      and(
        eq(schema.recommendationHistory.userId, userId),
        eq(schema.recommendationHistory.source, "backlog"),
        ne(schema.recommendationHistory.action, "dismissed"),
      ),
    )
    .orderBy(desc(schema.recommendationHistory.createdAt))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const game = gamesById.get(row.gameId);
  const classified = game
    ? classifyGame(toBacklogGameInput(game))
    : null;

  const verdict = evaluateStickyBacklogPick({
    createdAt: row.createdAt,
    action: row.action,
    playtimeAtShow: extractPlaytimeAtShow(row.explanation),
    hardExcluded: game ? isHardExcludedByLearned(learned, game.id) : true,
    game: game
      ? {
          id: game.id,
          status: game.status,
          playtimeMinutes: game.playtimeMinutes,
          lastPlayedAt: game.lastPlayedAt,
          inBacklog: classified?.inBacklog ?? false,
        }
      : null,
  });

  if (!verdict.valid || !game) return null;

  return {
    id: game.id,
    historyId: row.historyId,
    gameId: game.id,
    name: game.name,
    steamAppId: game.steamAppId,
    coverUrl: game.coverUrl,
    genres: game.genres,
    rating: game.rating,
    playtimeMinutes: game.playtimeMinutes,
    score: Number(row.score),
    explanation: parseExplanation(row.explanation),
    action: row.action,
  };
}

async function generateBacklogPick(options: {
  limit: number;
  /** Force a new pick even when a sticky one is still valid. */
  force?: boolean;
  /** Exclude these games when forcing "another pick". */
  excludeGameIds?: string[];
}): Promise<
  | { ok: true; recommendations: RecommendationDto[] }
  | { ok: false; message: string }
> {
  const user = await requireUser();

  if (!options.force) {
    const sticky = await loadStickyBacklogRecommendation(user.id);
    if (sticky) {
      return { ok: true, recommendations: [sticky] };
    }
  }

  const games = await loadLibraryGamesForUser(user.id);
  if (games.length === 0) {
    return {
      ok: false,
      message: "Your library is empty. Import your Steam games first.",
    };
  }

  const [
    preferences,
    { excludedGameIds, recentlyRecommendedGameIds, history },
    learned,
  ] = await Promise.all([
    loadUserPreferencesForUser(user.id),
    loadExclusionContextForUser(user.id),
    loadLearnedPreferencesForUser(user.id),
  ]);

  const scored = generateRecommendations(
    games,
    {
      preferences,
      excludedGameIds,
      recentlyRecommendedGameIds,
      sessionExcludedGameIds: options.excludeGameIds,
      history,
      learned,
      mode: "backlog",
      strategy: "BACKLOG",
    },
    { limit: options.limit, strategy: "BACKLOG" },
  );

  if (scored.length === 0) {
    return {
      ok: false,
      message:
        "No backlog games matched right now. Try syncing Steam or clearing dismissals.",
    };
  }

  const db = getDb();
  const historyRows = await db
    .insert(schema.recommendationHistory)
    .values(
      scored.map((rec) => ({
        userId: user.id,
        gameId: rec.game.id,
        score: rec.score.toFixed(3),
        explanation: serializeExplanation(rec.explanation, {
          strategy: rec.strategy,
          scoring: {
            ...rec.scoring,
            playtimeAtShow: rec.game.playtimeMinutes,
          },
        }),
        action: "shown" as const,
        source: "backlog" as const,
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
      historyId: historyByGame.get(rec.game.id) ?? historyRows[index]?.id ?? "",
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
}

/**
 * Stable backlog challenge pick — reused across refreshes until the game
 * is played, completed, dismissed, or the user asks for another.
 */
export async function getOrRefreshBacklogRecommendationAction(): Promise<
  | { ok: true; recommendation: RecommendationDto }
  | { ok: false; message: string }
> {
  try {
    const result = await generateBacklogPick({ limit: 1, force: false });
    if (!result.ok) return result;
    const recommendation = result.recommendations[0];
    if (!recommendation) {
      return { ok: false, message: "No backlog recommendation available." };
    }
    return { ok: true, recommendation };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not pick a backlog game." };
  }
}

/** @deprecated Prefer getOrRefreshBacklogRecommendationAction */
export async function generateBacklogRecommendationAction(): Promise<
  | { ok: true; recommendation: RecommendationDto }
  | { ok: false; message: string }
> {
  return getOrRefreshBacklogRecommendationAction();
}

export async function pickOneBacklogChallengeAction(): Promise<
  | {
      ok: true;
      recommendation: RecommendationDto;
      challenge: { minutes: number; message: string };
    }
  | { ok: false; message: string }
> {
  try {
    const user = await requireUser();
    const sticky = await loadStickyBacklogRecommendation(user.id);
    const result = await generateBacklogPick({
      limit: 1,
      force: true,
      excludeGameIds: sticky ? [sticky.gameId] : undefined,
    });
    if (!result.ok) return result;
    const recommendation = result.recommendations[0];
    if (!recommendation) {
      return { ok: false, message: "No challenge available right now." };
    }

    const minutes = 30;
    return {
      ok: true,
      recommendation,
      challenge: {
        minutes,
        message: challengeMessage(recommendation.name, minutes),
      },
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not create a backlog challenge." };
  }
}

export async function markBacklogGameStatusAction(
  raw: unknown,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const user = await requireUser();
    const parsed = markStatusSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, message: "Invalid status update." };
    }

    const { gameId, status } = parsed.data;
    const db = getDb();
    const games = await loadLibraryGamesForUser(user.id);
    const game = games.find((item) => item.id === gameId);
    if (!game) {
      return { ok: false, message: "Game not found in your library." };
    }

    await db
      .update(schema.userGames)
      .set({ status, updatedAt: new Date() })
      .where(
        and(
          eq(schema.userGames.userId, user.id),
          eq(schema.userGames.gameId, gameId),
        ),
      );

    if (status === "NOT_INTERESTED" || status === "COMPLETED") {
      const currentLearned = await loadLearnedPreferencesForUser(user.id);
      const applied = applyFeedbackLearning(currentLearned, status, {
        id: game.id,
        genres: game.genres,
        tags: game.tags,
        estimatedSessionMinutes: game.estimatedSessionMinutes,
        playtimeMinutes: game.playtimeMinutes,
      });
      await saveLearnedPreferencesForUser(user.id, applied.learned);
    }

    // Undo completed / clear hard rejection signal so the game can be picked again.
    if (status === "UNPLAYED" || status === "PLAYING") {
      const currentLearned = await loadLearnedPreferencesForUser(user.id);
      if (currentLearned.gameSignals[gameId]) {
        const next = {
          ...currentLearned,
          gameSignals: { ...currentLearned.gameSignals },
        };
        delete next.gameSignals[gameId];
        await saveLearnedPreferencesForUser(user.id, next);
      }
    }

    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: "Could not update game status." };
  }
}
