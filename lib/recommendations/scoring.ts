import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";

import { buildBehavioralCentroid } from "./engine/centroid";
import { strategyWeights } from "./engine/config";
import { extractFeatures } from "./engine/features/extract";
import { moodLabel, sessionLengthLabel } from "./engine/labels";
import { buildPreferenceProfile } from "./engine/profile/build-profile";
import { scoreFromFeatures } from "./engine/score";
import { selectStrategy } from "./engine/strategy/select";
import type {
  GameInput,
  RecommendationContext,
  ScoreBreakdown,
  ScoreSignals,
} from "./types";

export { moodLabel, sessionLengthLabel };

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

/**
 * Score a single game through Engine 2.0 features.
 * Prefer `generateRecommendations` for full ranking.
 */
export function scoreGame(
  game: GameInput,
  context: RecommendationContext,
): { score: number; breakdown: ScoreBreakdown; signals: ScoreSignals } {
  const now = context.now ?? new Date();
  const learned = context.learned ?? emptyLearnedPreferences();
  const libraryStats = context.libraryStats ?? {
    totalLibrary: 1,
    backlogSize: game.playtimeMinutes === 0 ? 1 : 0,
    completed: 0,
    abandoned: 0,
    unplayed: game.playtimeMinutes === 0 ? 1 : 0,
  };

  const profile = buildPreferenceProfile({
    preferences: context.preferences,
    games: [game],
    learned,
    now,
  });

  const strategy = selectStrategy({
    preferences: context.preferences,
    libraryStats,
    forced:
      context.strategy ??
      (context.mode === "backlog" ? "BACKLOG" : undefined),
  });

  const weights = strategyWeights[strategy];
  const historyByGame = new Map<string, Date>();
  for (const event of context.history ?? []) {
    const prev = historyByGame.get(event.gameId);
    if (!prev || event.shownAt > prev) {
      historyByGame.set(event.gameId, event.shownAt);
    }
  }
  for (const id of context.recentlyRecommendedGameIds) {
    if (!historyByGame.has(id)) {
      historyByGame.set(id, now);
    }
  }

  const extracted = extractFeatures(game, {
    preferences: context.preferences,
    learned,
    profile,
    strategy,
    weights,
    centroid: buildBehavioralCentroid([game]),
    historyByGame,
    now,
    libraryStats,
  });

  const breakdown = scoreFromFeatures({
    features: extracted.features,
    weights,
    signals: extracted.signals,
  });

  return {
    score: breakdown.finalScore,
    breakdown: toLegacyBreakdown(extracted.features),
    signals: {
      matchedGenreLabels: extracted.signals.matchedGenres,
      matchedMood: extracted.signals.matchedMood,
      sessionLengthMatched: extracted.signals.sessionLengthMatched,
      sessionLengthPreference: extracted.signals.sessionLengthPreference,
      multiplayerMatched: extracted.signals.multiplayerMatched,
      multiplayerPreference: extracted.signals.multiplayerPreference,
      daysSinceLastPlayed: extracted.signals.daysSinceLastPlayed,
      playtimeMinutes: extracted.signals.playtimeMinutes,
      rating: extracted.signals.rating,
    },
  };
}
