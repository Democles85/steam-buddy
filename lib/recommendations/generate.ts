import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";

import { ENGINE_TOP_N, runRecommendationPipeline } from "./engine";
import type { RecommendationStrategy } from "./engine/types";
import type {
  GameInput,
  RecommendationContext,
  ScoreBreakdown,
  ScoreSignals,
  ScoredRecommendation,
} from "./types";

export type GenerateOptions = {
  limit?: number;
  strategy?: RecommendationStrategy;
  debug?: boolean;
};

function toLegacyBreakdown(components: {
  preferenceFit: number;
  behavioralFit: number;
  contextualFit: number;
  backlogFit: number;
  quality: number;
  novelty: number;
  freshness: number;
  feedbackFit: number;
}): ScoreBreakdown {
  return {
    genre: components.preferenceFit * 0.35,
    tag: components.preferenceFit * 0.15,
    mood: components.contextualFit * 0.4,
    sessionLength: components.contextualFit * 0.3,
    multiplayer: components.contextualFit * 0.2,
    rating: components.quality * 0.5,
    playtime: components.backlogFit * 0.35,
    recentlyPlayedPenalty: 0,
    recentlyRecommendedPenalty: (100 - components.freshness) * -0.2,
    learnedFeedback: (components.feedbackFit - 100) * 0.2,
  };
}

function toLegacySignals(
  game: GameInput,
  signals: {
    matchedGenres: string[];
    matchedMood: ScoreSignals["matchedMood"];
    sessionLengthMatched: boolean;
    sessionLengthPreference: ScoreSignals["sessionLengthPreference"];
    multiplayerMatched: boolean;
    multiplayerPreference: ScoreSignals["multiplayerPreference"];
    daysSinceLastPlayed: number | null;
    playtimeMinutes: number;
    rating: number | null;
  },
): ScoreSignals {
  return {
    matchedGenreLabels: signals.matchedGenres,
    matchedMood: signals.matchedMood,
    sessionLengthMatched: signals.sessionLengthMatched,
    sessionLengthPreference: signals.sessionLengthPreference,
    multiplayerMatched: signals.multiplayerMatched,
    multiplayerPreference: signals.multiplayerPreference,
    daysSinceLastPlayed: signals.daysSinceLastPlayed,
    playtimeMinutes: signals.playtimeMinutes,
    rating: signals.rating,
  };
}

/**
 * Unified Recommendation Engine 2.0 entry point.
 * Returns the legacy ScoredRecommendation shape for existing UI/actions.
 */
export function generateRecommendations(
  games: GameInput[],
  context: RecommendationContext,
  options: GenerateOptions = {},
): ScoredRecommendation[] {
  const limit = options.limit ?? ENGINE_TOP_N;

  const results = runRecommendationPipeline({
    games,
    preferences: context.preferences,
    learned: context.learned ?? emptyLearnedPreferences(),
    excludedGameIds: context.excludedGameIds,
    sessionExcludedGameIds: context.sessionExcludedGameIds,
    history: context.history ?? [],
    libraryStats: context.libraryStats,
    strategy:
      options.strategy ??
      context.strategy ??
      (context.mode === "backlog" ? "BACKLOG" : undefined),
    now: context.now,
    limit,
    debug: options.debug,
  });

  return results.map((result) => ({
    game: result.game,
    score: result.score,
    breakdown: toLegacyBreakdown(result.breakdown.components),
    signals: toLegacySignals(result.game, result.breakdown.signals),
    explanation: result.explanation,
    strategy: result.strategy,
    scoring: {
      components: { ...result.breakdown.components },
      finalScore: result.breakdown.finalScore,
      exploration: result.exploration,
    },
  }));
}
