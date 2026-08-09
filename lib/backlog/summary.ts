import type { BacklogHealthScore, BacklogStatistics } from "./types";

/**
 * Deterministic, playful summary from real stats only.
 */
export function buildBacklogSummary(
  stats: BacklogStatistics,
  health: BacklogHealthScore,
): string {
  if (stats.totalLibrary === 0) {
    return "Your backlog is empty. Either you're incredibly disciplined… or you haven't connected Steam yet.";
  }

  if (health.insufficientData) {
    return `You've got ${stats.totalLibrary} game${stats.totalLibrary === 1 ? "" : "s"} tracked so far. Sync a bigger library and we'll give you a proper health check.`;
  }

  const score = health.score ?? 0;
  const waiting = stats.backlogSize;

  if (score >= 90) {
    return `You're keeping your backlog under control. ${stats.completed} completed, ${waiting} still on the shelf — that's a solid balance.`;
  }

  if (score >= 75) {
    return `You're finishing games almost as quickly as you add them. ${stats.completed} done, ${stats.unplayed} still untouched.`;
  }

  if (score >= 50) {
    return `You've got a healthy amount of variety, but your backlog is starting to grow. ${waiting} games are waiting for you.`;
  }

  if (waiting >= 100) {
    return `You have ${waiting} games waiting for you. At this point, your backlog has its own backlog.`;
  }

  if (score >= 25) {
    return `You own ${stats.totalLibrary} games and haven't played ${stats.unplayed} of them. A few focused sessions would go a long way.`;
  }

  return `You own ${stats.totalLibrary} games and ${stats.unplayedPercentage}% are still unplayed. The good news: every great library started somewhere.`;
}
