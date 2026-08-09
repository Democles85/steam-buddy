import type { RecommendationFeedbackType } from "@/lib/recommendations/feedback/types";

export type EvaluationEvent = {
  score: number;
  confidence?: number;
  strategy?: string;
  feedback?: RecommendationFeedbackType | null;
  action?: "shown" | "saved" | "dismissed" | "played";
};

export type EvaluationReport = {
  total: number;
  acceptanceRate: number;
  rejectionRate: number;
  averageScore: number;
  averageConfidence: number | null;
  feedbackByReason: Record<string, number>;
  acceptanceByStrategy: Record<string, { total: number; accepted: number }>;
};

/**
 * Offline metrics helper for historical recommendation events.
 * Does not auto-tune production weights.
 */
export function evaluateRecommendationEvents(
  events: EvaluationEvent[],
): EvaluationReport {
  const feedbackByReason: Record<string, number> = {};
  const acceptanceByStrategy: Record<
    string,
    { total: number; accepted: number }
  > = {};

  let accepted = 0;
  let rejected = 0;
  let scoreSum = 0;
  let confidenceSum = 0;
  let confidenceCount = 0;

  for (const event of events) {
    scoreSum += event.score;
    if (typeof event.confidence === "number") {
      confidenceSum += event.confidence;
      confidenceCount += 1;
    }

    const strategy = event.strategy ?? "UNKNOWN";
    acceptanceByStrategy[strategy] ??= { total: 0, accepted: 0 };
    acceptanceByStrategy[strategy]!.total += 1;

    const isAccepted =
      event.action === "saved" ||
      event.action === "played" ||
      event.feedback === "LIKED" ||
      event.feedback === "SAVED" ||
      event.feedback === "PLAYED";
    const isRejected =
      event.action === "dismissed" ||
      event.feedback === "NOT_INTERESTED" ||
      event.feedback === "GENRE_DISLIKE";

    if (isAccepted) {
      accepted += 1;
      acceptanceByStrategy[strategy]!.accepted += 1;
    }
    if (isRejected) rejected += 1;

    if (event.feedback) {
      feedbackByReason[event.feedback] =
        (feedbackByReason[event.feedback] ?? 0) + 1;
    }
  }

  const total = events.length;
  return {
    total,
    acceptanceRate: total === 0 ? 0 : accepted / total,
    rejectionRate: total === 0 ? 0 : rejected / total,
    averageScore: total === 0 ? 0 : scoreSum / total,
    averageConfidence:
      confidenceCount === 0 ? null : confidenceSum / confidenceCount,
    feedbackByReason,
    acceptanceByStrategy,
  };
}
