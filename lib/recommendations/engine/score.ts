import type {
  RecommendationFeatures,
  RecommendationScoreBreakdown,
  RecommendationWeights,
  FeatureSignals,
} from "./types";

function weighted(
  features: RecommendationFeatures,
  weights: RecommendationWeights,
): RecommendationFeatures {
  return {
    preferenceFit: features.preferenceFit * weights.preferenceFit,
    behavioralFit: features.behavioralFit * weights.behavioralFit,
    contextualFit: features.contextualFit * weights.contextualFit,
    backlogFit: features.backlogFit * weights.backlogFit,
    quality: features.quality * weights.quality,
    novelty: features.novelty * weights.novelty,
    freshness: features.freshness * weights.freshness,
    feedbackFit: features.feedbackFit * weights.feedbackFit,
  };
}

export function scoreFromFeatures(input: {
  features: RecommendationFeatures;
  weights: RecommendationWeights;
  signals: FeatureSignals;
  extraPenalties?: Record<string, number>;
}): RecommendationScoreBreakdown {
  const weightedComponents = weighted(input.features, input.weights);
  const penalties = { ...(input.extraPenalties ?? {}) };

  if (input.signals.moodConflict) {
    penalties.moodConflict = -8;
  }

  const positive = Object.values(weightedComponents).reduce((a, b) => a + b, 0);
  const penaltySum = Object.values(penalties).reduce((a, b) => a + b, 0);
  const finalScore = Math.max(0, Math.min(100, positive + penaltySum));

  return {
    components: input.features,
    weights: input.weights,
    weightedComponents,
    penalties,
    finalScore,
    signals: input.signals,
  };
}
