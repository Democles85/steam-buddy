import type {
  BacklogAgeBucket,
  ClassifiedBacklogGame,
} from "./types";

const MS_DAY = 1000 * 60 * 60 * 24;

function bucketId(days: number): BacklogAgeBucket["id"] {
  if (days < 90) return "under_3_months";
  if (days < 365) return "months_3_to_12";
  if (days < 365 * 3) return "years_1_to_3";
  return "years_3_plus";
}

const LABELS: Record<BacklogAgeBucket["id"], string> = {
  under_3_months: "< 3 months",
  months_3_to_12: "3–12 months",
  years_1_to_3: "1–3 years",
  years_3_plus: "3+ years",
  unknown: "Unknown",
};

/**
 * Age of actionable backlog games using Steam Buddy `addedAt` (import time).
 * Not Steam acquisition date — labeled as such in the report.
 */
export function computeBacklogAge(
  classified: ClassifiedBacklogGame[],
  now: Date = new Date(),
): {
  source: "added_to_app" | "unavailable";
  buckets: BacklogAgeBucket[];
} {
  const backlog = classified.filter((g) => g.inBacklog);
  const withDate = backlog.filter((g) => g.addedAt != null);

  if (withDate.length === 0) {
    return {
      source: "unavailable",
      buckets: [],
    };
  }

  const counts: Record<BacklogAgeBucket["id"], number> = {
    under_3_months: 0,
    months_3_to_12: 0,
    years_1_to_3: 0,
    years_3_plus: 0,
    unknown: backlog.length - withDate.length,
  };

  for (const game of withDate) {
    const days = (now.getTime() - game.addedAt!.getTime()) / MS_DAY;
    counts[bucketId(days)] += 1;
  }

  const order: BacklogAgeBucket["id"][] = [
    "under_3_months",
    "months_3_to_12",
    "years_1_to_3",
    "years_3_plus",
    "unknown",
  ];

  const buckets = order
    .filter((id) => counts[id] > 0)
    .map((id) => ({
      id,
      label: LABELS[id],
      count: counts[id],
    }));

  return { source: "added_to_app", buckets };
}
