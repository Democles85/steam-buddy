import type { ClassifiedBacklogGame, BacklogStatistics } from "./types";

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

export function computeBacklogStatistics(
  classified: ClassifiedBacklogGame[],
): BacklogStatistics {
  const totalLibrary = classified.length;
  let unplayed = 0;
  let started = 0;
  let playing = 0;
  let abandoned = 0;
  let completed = 0;
  let notInterested = 0;

  for (const game of classified) {
    switch (game.classification) {
      case "UNPLAYED":
        unplayed += 1;
        break;
      case "STARTED":
        started += 1;
        break;
      case "PLAYING":
        playing += 1;
        break;
      case "ABANDONED":
        abandoned += 1;
        break;
      case "COMPLETED":
        completed += 1;
        break;
      case "NOT_INTERESTED":
        notInterested += 1;
        break;
    }
  }

  const backlogSize = unplayed + started + playing + abandoned;
  const activeCount = playing;

  return {
    totalLibrary,
    unplayed,
    started,
    playing,
    abandoned,
    completed,
    notInterested,
    backlogSize,
    unplayedPercentage: pct(unplayed, totalLibrary),
    completedPercentage: pct(completed, totalLibrary),
    abandonedPercentage: pct(abandoned, totalLibrary),
    backlogRatio: pct(unplayed, totalLibrary),
    activeCount,
  };
}
