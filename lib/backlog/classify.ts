import { backlogHealthConfig } from "./config";
import type {
  BacklogClass,
  BacklogGameInput,
  ClassifiedBacklogGame,
} from "./types";

function daysBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24);
}

export type ClassifyOptions = {
  now?: Date;
  unplayedThresholdMinutes?: number;
  abandonedAfterDays?: number;
  activeWithinDays?: number;
};

/**
 * Derive backlog class from explicit status + playtime + recency.
 * Explicit COMPLETED / NOT_INTERESTED always win.
 * Explicit PLAYING is never auto-abandoned.
 */
export function classifyGame(
  game: BacklogGameInput,
  options: ClassifyOptions = {},
): ClassifiedBacklogGame {
  const now = options.now ?? new Date();
  const unplayedThreshold =
    options.unplayedThresholdMinutes ??
    backlogHealthConfig.unplayedThresholdMinutes;
  const abandonedAfter =
    options.abandonedAfterDays ?? backlogHealthConfig.abandonedAfterDays;
  const activeWithin =
    options.activeWithinDays ?? backlogHealthConfig.activeWithinDays;

  const playtime = Math.max(0, game.playtimeMinutes);
  const status = game.status;

  let classification: BacklogClass;

  if (status === "COMPLETED") {
    classification = "COMPLETED";
  } else if (status === "NOT_INTERESTED") {
    classification = "NOT_INTERESTED";
  } else if (status === "PLAYING") {
    // Explicit playing is never auto-abandoned or forced to unplayed.
    classification = "PLAYING";
  } else if (playtime < unplayedThreshold) {
    classification = "UNPLAYED";
  } else if (status === "ABANDONED") {
    classification = "ABANDONED";
  } else {
    const last = game.lastPlayedAt;
    const daysSince = last ? daysBetween(last, now) : Number.POSITIVE_INFINITY;

    if (daysSince <= activeWithin) {
      classification = "PLAYING";
    } else if (daysSince > abandonedAfter) {
      classification = "ABANDONED";
    } else {
      classification = "STARTED";
    }
  }

  const inBacklog =
    classification === "UNPLAYED" ||
    classification === "STARTED" ||
    classification === "PLAYING" ||
    classification === "ABANDONED";

  return { ...game, classification, inBacklog };
}

export function classifyLibrary(
  games: BacklogGameInput[],
  options: ClassifyOptions = {},
): ClassifiedBacklogGame[] {
  return games.map((game) => classifyGame(game, options));
}

export function isActionableBacklogGame(
  game: ClassifiedBacklogGame,
): boolean {
  return game.inBacklog;
}
