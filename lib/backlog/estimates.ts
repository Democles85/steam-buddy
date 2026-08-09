import { backlogHealthConfig } from "./config";
import type { ClassifiedBacklogGame, TimeEstimate } from "./types";

/**
 * Estimate time using session-length metadata only.
 * We do not invent full completion (HLTB-style) hours.
 */
export function estimateBacklogTime(
  classified: ClassifiedBacklogGame[],
): TimeEstimate {
  const backlog = classified.filter((g) => g.inBacklog);
  let minutesKnown = 0;
  let withEstimate = 0;
  let withoutEstimate = 0;

  for (const game of backlog) {
    if (
      typeof game.estimatedSessionMinutes === "number" &&
      game.estimatedSessionMinutes > 0
    ) {
      minutesKnown += game.estimatedSessionMinutes;
      withEstimate += 1;
    } else {
      withoutEstimate += 1;
    }
  }

  const coveragePercentage =
    backlog.length === 0
      ? 0
      : Math.round((withEstimate / backlog.length) * 1000) / 10;

  if (withEstimate === 0) {
    return {
      sessionHoursKnown: null,
      gamesWithEstimate: 0,
      gamesWithoutEstimate: withoutEstimate,
      coveragePercentage: 0,
      methodology: "unavailable",
      note: "Full completion-time data isn't available. We also don't have session-length estimates for your backlog games yet.",
      dailyEquivalents: backlogHealthConfig.dailyPlayHoursOptions.map(
        (hoursPerDay) => ({
          hoursPerDay,
          days: null,
          years: null,
        }),
      ),
    };
  }

  const sessionHoursKnown = Math.round((minutesKnown / 60) * 10) / 10;

  const dailyEquivalents = backlogHealthConfig.dailyPlayHoursOptions.map(
    (hoursPerDay) => {
      const days = sessionHoursKnown / hoursPerDay;
      return {
        hoursPerDay,
        days: Math.round(days * 10) / 10,
        years: Math.round((days / 365) * 10) / 10,
      };
    },
  );

  return {
    sessionHoursKnown,
    gamesWithEstimate: withEstimate,
    gamesWithoutEstimate: withoutEstimate,
    coveragePercentage,
    methodology: "session_metadata",
    note: `Estimate based on typical session length for ${withEstimate} of ${backlog.length} backlog games (${coveragePercentage}% coverage). This is not full completion time.`,
    dailyEquivalents,
  };
}
