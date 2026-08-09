import type { BacklogBreakdownSlice, BacklogStatistics } from "./types";

function slice(
  id: BacklogBreakdownSlice["id"],
  label: string,
  count: number,
  total: number,
): BacklogBreakdownSlice {
  return {
    id,
    label,
    count,
    percentage: total <= 0 ? 0 : Math.round((count / total) * 1000) / 10,
  };
}

/** Visual library breakdown (library percentages). */
export function buildLibraryBreakdown(
  stats: BacklogStatistics,
): BacklogBreakdownSlice[] {
  const total = stats.totalLibrary;
  // Combine STARTED + PLAYING for the bar labeled "Started" to match product copy,
  // while abandoned stays separate when non-zero.
  const startedCombined = stats.started + stats.playing;

  const slices = [
    slice("UNPLAYED", "Unplayed", stats.unplayed, total),
    slice("STARTED", "Started", startedCombined, total),
    slice("ABANDONED", "Abandoned", stats.abandoned, total),
    slice("COMPLETED", "Completed", stats.completed, total),
    slice("NOT_INTERESTED", "Not Interested", stats.notInterested, total),
  ];

  return slices.filter((s) => s.count > 0 || total === 0);
}
