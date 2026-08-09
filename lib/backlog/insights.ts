import { backlogHealthConfig } from "./config";
import type {
  BacklogInsightGame,
  ClassifiedBacklogGame,
} from "./types";

function toInsight(game: ClassifiedBacklogGame): BacklogInsightGame {
  return {
    id: game.id,
    name: game.name,
    coverUrl: game.coverUrl,
    steamAppId: game.steamAppId,
    playtimeMinutes: game.playtimeMinutes,
    lastPlayedAt: game.lastPlayedAt,
    classification: game.classification,
    genres: game.genres,
  };
}

function daysSince(date: Date | null, now: Date): number {
  if (!date) return Number.POSITIVE_INFINITY;
  return (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
}

function sortByPlaytimeThenRecency(
  a: ClassifiedBacklogGame,
  b: ClassifiedBacklogGame,
  now: Date,
): number {
  if (b.playtimeMinutes !== a.playtimeMinutes) {
    return b.playtimeMinutes - a.playtimeMinutes;
  }
  return daysSince(a.lastPlayedAt, now) - daysSince(b.lastPlayedAt, now);
}

export function pickForgottenGames(
  classified: ClassifiedBacklogGame[],
  now: Date = new Date(),
  limit: number = backlogHealthConfig.insightListLimit,
): BacklogInsightGame[] {
  const threshold = backlogHealthConfig.forgottenAfterDays;
  const unplayedMin = backlogHealthConfig.unplayedThresholdMinutes;

  return classified
    .filter(
      (g) =>
        g.inBacklog &&
        g.playtimeMinutes > unplayedMin &&
        daysSince(g.lastPlayedAt, now) > threshold &&
        g.classification !== "COMPLETED" &&
        g.classification !== "NOT_INTERESTED",
    )
    .sort((a, b) => daysSince(b.lastPlayedAt, now) - daysSince(a.lastPlayedAt, now))
    .slice(0, limit)
    .map(toInsight);
}

export function pickBarelyPlayedGames(
  classified: ClassifiedBacklogGame[],
  limit: number = backlogHealthConfig.insightListLimit,
): BacklogInsightGame[] {
  const low = backlogHealthConfig.unplayedThresholdMinutes;
  const high = backlogHealthConfig.lowPlaytimeThresholdMinutes;

  return classified
    .filter(
      (g) =>
        g.inBacklog &&
        g.playtimeMinutes > low &&
        g.playtimeMinutes < high &&
        g.classification !== "COMPLETED" &&
        g.classification !== "NOT_INTERESTED",
    )
    .sort((a, b) => a.playtimeMinutes - b.playtimeMinutes)
    .slice(0, limit)
    .map(toInsight);
}

export function pickFinishStartedGames(
  classified: ClassifiedBacklogGame[],
  now: Date = new Date(),
  limit: number = backlogHealthConfig.insightListLimit,
): BacklogInsightGame[] {
  const minPlay = backlogHealthConfig.lowPlaytimeThresholdMinutes;

  return classified
    .filter(
      (g) =>
        g.inBacklog &&
        g.playtimeMinutes >= minPlay &&
        (g.classification === "STARTED" ||
          g.classification === "PLAYING" ||
          g.classification === "ABANDONED"),
    )
    .sort((a, b) => sortByPlaytimeThenRecency(a, b, now))
    .slice(0, limit)
    .map(toInsight);
}
