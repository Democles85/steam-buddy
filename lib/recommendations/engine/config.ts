import type {
  PreferenceEvidenceSource,
  RecommendationStrategy,
  RecommendationWeights,
} from "./types";

export const ENGINE_TOP_N = 5;
export const CANDIDATE_POOL_SIZE = 300;

export const evidenceWeights: Record<PreferenceEvidenceSource, number> = {
  EXPLICIT_PREFERENCE: 1.0,
  COMPLETION: 0.8,
  PLAYTIME: 0.8,
  PLAY_HISTORY: 0.7,
  RECOMMENDATION_ACCEPTANCE: 0.7,
  RECOMMENDATION_FEEDBACK: 0.8,
  GAME_STATUS: 0.5,
  OWNERSHIP: 0.1,
};

export const strategyWeights: Record<
  RecommendationStrategy,
  RecommendationWeights
> = {
  BALANCED: {
    preferenceFit: 0.28,
    behavioralFit: 0.18,
    contextualFit: 0.16,
    backlogFit: 0.1,
    quality: 0.1,
    novelty: 0.06,
    freshness: 0.06,
    feedbackFit: 0.06,
  },
  BACKLOG: {
    preferenceFit: 0.22,
    behavioralFit: 0.12,
    contextualFit: 0.14,
    backlogFit: 0.28,
    quality: 0.08,
    novelty: 0.04,
    freshness: 0.06,
    feedbackFit: 0.06,
  },
  REDISCOVERY: {
    preferenceFit: 0.2,
    behavioralFit: 0.22,
    contextualFit: 0.12,
    backlogFit: 0.22,
    quality: 0.08,
    novelty: 0.04,
    freshness: 0.06,
    feedbackFit: 0.06,
  },
  DISCOVERY: {
    preferenceFit: 0.18,
    behavioralFit: 0.1,
    contextualFit: 0.14,
    backlogFit: 0.06,
    quality: 0.14,
    novelty: 0.22,
    freshness: 0.08,
    feedbackFit: 0.08,
  },
  COMFORT: {
    preferenceFit: 0.2,
    behavioralFit: 0.14,
    contextualFit: 0.28,
    backlogFit: 0.1,
    quality: 0.1,
    novelty: 0.06,
    freshness: 0.06,
    feedbackFit: 0.06,
  },
  CHALLENGE: {
    preferenceFit: 0.2,
    behavioralFit: 0.14,
    contextualFit: 0.28,
    backlogFit: 0.1,
    quality: 0.1,
    novelty: 0.06,
    freshness: 0.06,
    feedbackFit: 0.06,
  },
};

export const freshnessConfig = {
  halfLifeDays: 7,
  maxPenalty: 40,
};

export const diversityConfig = {
  maxSamePrimaryGenre: 2,
  similarityPenalty: 12,
  protectTopN: 1,
};

export const explorationConfig = {
  percentage: 0.15,
  minimumCompatibility: 45,
};

export const profileConfig = {
  valueMin: -1,
  valueMax: 1,
  confidenceMin: 0,
  confidenceMax: 1,
  /** Softening for repeated identical evidence. */
  diminishingFactor: 0.65,
  explicitConfidenceFloor: 0.55,
  meaningfulPlayMinutes: 60,
  highPlaytimeMinutes: 600,
};

export const strategyThresholds = {
  backlogRatioForBacklog: 0.55,
  abandonedRatioForRediscovery: 0.2,
  minLibraryForAutoStrategy: 8,
};

/** Re-export mood maps from legacy config for contextual fit. */
export {
  MOOD_TAG_MAP,
  MOOD_CONFLICT_MAP,
  GENRE_ALIASES,
} from "@/lib/recommendations/config";

export function assertWeightsSumToOne(
  weights: RecommendationWeights,
  tolerance = 0.001,
): boolean {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  return Math.abs(sum - 1) <= tolerance;
}
