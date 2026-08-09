import { computeBacklogAge } from "./age";
import { buildLibraryBreakdown } from "./breakdown";
import { classifyLibrary, type ClassifyOptions } from "./classify";
import { estimateBacklogTime } from "./estimates";
import {
  pickBarelyPlayedGames,
  pickFinishStartedGames,
  pickForgottenGames,
} from "./insights";
import { computeHealthScore } from "./score";
import { computeBacklogStatistics } from "./statistics";
import { buildBacklogSummary } from "./summary";
import type { BacklogGameInput, BacklogReport } from "./types";

export type CalculateBacklogOptions = ClassifyOptions & {
  insightLimit?: number;
};

export function calculateBacklogReport(
  games: BacklogGameInput[],
  options: CalculateBacklogOptions = {},
): BacklogReport {
  const now = options.now ?? new Date();
  const classified = classifyLibrary(games, { ...options, now });
  const stats = computeBacklogStatistics(classified);
  const health = computeHealthScore(stats);
  const summary = buildBacklogSummary(stats, health);
  const breakdown = buildLibraryBreakdown(stats);
  const age = computeBacklogAge(classified, now);
  const timeEstimate = estimateBacklogTime(classified);
  const limit = options.insightLimit;

  return {
    stats,
    health,
    summary,
    breakdown,
    age,
    timeEstimate,
    forgotten: pickForgottenGames(classified, now, limit),
    barelyPlayed: pickBarelyPlayedGames(classified, limit),
    finishStarted: pickFinishStartedGames(classified, now, limit),
    classified,
  };
}
