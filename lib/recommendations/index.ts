export { SCORING_WEIGHTS, DEFAULT_TOP_N } from "./config";
export { explanationConfig } from "./explanation-config";
export { filterCandidates } from "./filtering";
export { scoreGame } from "./scoring";
export {
  buildRecommendationExplanation,
  serializeExplanation,
  parseExplanation,
  explanationSearchText,
  FALLBACK_SUMMARY,
} from "./explanations";
export { generateRecommendations } from "./generate";
export {
  evaluateStickyBacklogPick,
  extractPlaytimeAtShow,
  RECOMMENDATION_SOURCES,
  type RecommendationSource,
} from "./channels";
export {
  FEEDBACK_OPTIONS,
  FEEDBACK_WEIGHTS,
  applyFeedbackLearning,
  emptyLearnedPreferences,
  submitFeedbackSchema,
} from "./feedback";
export type {
  GameInput,
  UserPreferences,
  RecommendationContext,
  RecommendationMode,
  ScoredRecommendation,
  RecommendationExplanation,
  RecommendationReason,
  RecommendationReasonType,
  ScoreBreakdown,
  ScoreSignals,
  Mood,
  SessionLength,
  MultiplayerPreference,
  LearnedPreferences,
  UserGameStatus,
} from "./types";
export type { RecommendationFeedbackType } from "./feedback";
