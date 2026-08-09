import { strategyThresholds } from "../config";
import type { PipelineLibraryStats, RecommendationStrategy } from "../types";
import type { UserPreferences } from "@/lib/recommendations/types";

export function selectStrategy(input: {
  preferences: UserPreferences;
  libraryStats: PipelineLibraryStats;
  forced?: RecommendationStrategy;
}): RecommendationStrategy {
  if (input.forced) return input.forced;

  const { preferences, libraryStats } = input;
  const total = Math.max(1, libraryStats.totalLibrary);

  if (preferences.surpriseMe) return "DISCOVERY";
  if (preferences.mood === "relaxing") return "COMFORT";
  if (preferences.mood === "challenging") return "CHALLENGE";

  if (libraryStats.totalLibrary < strategyThresholds.minLibraryForAutoStrategy) {
    return "BALANCED";
  }

  const backlogRatio = libraryStats.backlogSize / total;
  const abandonedRatio = libraryStats.abandoned / total;
  const completedRatio = libraryStats.completed / total;

  if (
    backlogRatio >= strategyThresholds.backlogRatioForBacklog &&
    completedRatio < 0.25
  ) {
    return "BACKLOG";
  }

  if (abandonedRatio >= strategyThresholds.abandonedRatioForRediscovery) {
    return "REDISCOVERY";
  }

  return "BALANCED";
}
