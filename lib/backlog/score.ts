import { backlogHealthConfig } from "./config";
import type {
  BacklogHealthCategory,
  BacklogHealthScore,
  BacklogStatistics,
} from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function categoryForScore(score: number): BacklogHealthCategory {
  const match = backlogHealthConfig.categories.find(
    (c) => score >= c.min && score <= c.max,
  );
  const fallback = backlogHealthConfig.categories[backlogHealthConfig.categories.length - 1];
  const cat = match ?? fallback;
  return {
    id: cat.id,
    label: cat.label,
    tone: cat.tone,
    min: cat.min,
    max: cat.max,
  };
}

/**
 * Multi-factor health score in 0–100.
 * Higher is healthier (more completion, activity, control; fewer abandoned/unplayed).
 */
export function computeHealthScore(
  stats: BacklogStatistics,
): BacklogHealthScore {
  const insufficientData =
    stats.totalLibrary < backlogHealthConfig.minLibraryForScore;

  if (stats.totalLibrary === 0 || insufficientData) {
    return {
      score: null,
      category: null,
      factors: {
        completion: 0,
        activity: 0,
        backlogControl: 0,
        abandoned: 0,
        engagement: 0,
      },
      insufficientData: true,
    };
  }

  const { weights } = backlogHealthConfig;
  const total = stats.totalLibrary;

  // Completion: % completed of library (capped contribution).
  const completion = clamp(stats.completedPercentage / 40, 0, 1) * 100;

  // Activity: share of library currently active (playing).
  const activityRate = (stats.activeCount / total) * 100;
  const activity = clamp(activityRate / 15, 0, 1) * 100;

  // Backlog control: inverse of unplayed share (penalize huge never-touched piles).
  const backlogControl = clamp(100 - stats.unplayedPercentage, 0, 100);

  // Abandoned: inverse of abandoned share (explicit PLAYING never counted as abandoned).
  const abandoned = clamp(100 - stats.abandonedPercentage * 2.5, 0, 100);

  // Engagement: games with meaningful play that aren't not-interested
  // (started + playing + completed + abandoned) vs total.
  const engaged =
    stats.started + stats.playing + stats.completed + stats.abandoned;
  const engagement = clamp((engaged / total) * 100, 0, 100);

  const weighted =
    completion * weights.completion +
    activity * weights.activity +
    backlogControl * weights.backlogControl +
    abandoned * weights.abandoned +
    engagement * weights.engagement;

  const score = Math.round(clamp(weighted, 0, 100));

  return {
    score,
    category: categoryForScore(score),
    factors: {
      completion: Math.round(completion),
      activity: Math.round(activity),
      backlogControl: Math.round(backlogControl),
      abandoned: Math.round(abandoned),
      engagement: Math.round(engagement),
    },
    insufficientData: false,
  };
}
