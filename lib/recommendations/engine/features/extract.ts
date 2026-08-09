import type { EngineContext, FeatureSignals, RecommendationFeatures } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { computeBacklogFit } from "./backlog";
import { computeBehavioralFit } from "./behavioral";
import { applyContextualSignals, computeContextualFit } from "./contextual";
import { computeFeedbackFit } from "./feedback";
import { computeFreshness } from "./freshness";
import { computeNovelty } from "./novelty";
import { computePreferenceFit } from "./preference";
import { computeQuality } from "./quality";

export function extractFeatures(
  game: GameInput,
  ctx: EngineContext,
): {
  features: RecommendationFeatures;
  signals: FeatureSignals;
  freshnessPenalty: number;
} {
  const preference = computePreferenceFit(game, ctx);
  const behavioralFit = computeBehavioralFit(game, ctx);
  const contextual = computeContextualFit(game, ctx);
  const backlog = computeBacklogFit(game, ctx);
  const quality = computeQuality(game);
  const novelty = computeNovelty(game, ctx);
  const freshness = computeFreshness(game, ctx);
  const feedbackFit = computeFeedbackFit(game, ctx);

  const signals: FeatureSignals = {
    matchedGenres: preference.matchedGenres,
    matchedTags: preference.matchedTags,
    matchedMood: null,
    moodConflict: false,
    sessionLengthMatched: false,
    sessionLengthPreference: null,
    multiplayerMatched: false,
    multiplayerPreference: null,
    backlogClass: backlog.backlogClass,
    daysSinceLastPlayed: game.lastPlayedAt
      ? Math.floor(
          (ctx.now.getTime() - game.lastPlayedAt.getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : null,
    daysSinceShown: freshness.daysSinceShown,
    playtimeMinutes: game.playtimeMinutes,
    rating: game.rating,
    noveltyDistance: novelty.distance,
  };

  applyContextualSignals(contextual, ctx.preferences, signals);

  return {
    features: {
      preferenceFit: preference.score,
      behavioralFit,
      contextualFit: contextual.score,
      backlogFit: backlog.score,
      quality,
      novelty: novelty.score,
      freshness: freshness.score,
      feedbackFit,
    },
    signals,
    freshnessPenalty: freshness.penalty,
  };
}
