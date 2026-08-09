import type {
  GameInput,
  Mood,
  MultiplayerPreference,
  RecommendationExplanation,
  SessionLength,
  UserPreferences,
} from "@/lib/recommendations/types";
import type { LearnedPreferences } from "@/lib/recommendations/feedback/types";

export type PreferenceValue = {
  value: number;
  confidence: number;
};

export type PreferenceEvidenceSource =
  | "EXPLICIT_PREFERENCE"
  | "PLAYTIME"
  | "PLAY_HISTORY"
  | "COMPLETION"
  | "RECOMMENDATION_FEEDBACK"
  | "RECOMMENDATION_ACCEPTANCE"
  | "GAME_STATUS"
  | "OWNERSHIP";

export type PreferenceEvidence = {
  dimension: string;
  key: string;
  signal: number;
  confidence: number;
  source: PreferenceEvidenceSource;
  timestamp: Date;
};

export type UserPreferenceProfile = {
  genres: Record<string, PreferenceValue>;
  tags: Record<string, PreferenceValue>;
  difficulty: PreferenceValue;
  gameLength: PreferenceValue;
  multiplayer: PreferenceValue;
};

export type RecommendationStrategy =
  | "BALANCED"
  | "BACKLOG"
  | "REDISCOVERY"
  | "DISCOVERY"
  | "COMFORT"
  | "CHALLENGE";

export type RecommendationFeatures = {
  preferenceFit: number;
  behavioralFit: number;
  contextualFit: number;
  backlogFit: number;
  quality: number;
  novelty: number;
  freshness: number;
  feedbackFit: number;
};

export type RecommendationWeights = {
  preferenceFit: number;
  behavioralFit: number;
  contextualFit: number;
  backlogFit: number;
  quality: number;
  novelty: number;
  freshness: number;
  feedbackFit: number;
};

export type FeatureSignals = {
  matchedGenres: string[];
  matchedTags: string[];
  matchedMood: Mood | null;
  moodConflict: boolean;
  sessionLengthMatched: boolean;
  sessionLengthPreference: SessionLength | null;
  multiplayerMatched: boolean;
  multiplayerPreference: MultiplayerPreference | null;
  backlogClass:
    | "UNPLAYED"
    | "STARTED"
    | "PLAYING"
    | "ABANDONED"
    | "COMPLETED"
    | "NOT_INTERESTED"
    | "UNKNOWN";
  daysSinceLastPlayed: number | null;
  daysSinceShown: number | null;
  playtimeMinutes: number;
  rating: number | null;
  noveltyDistance: number;
};

export type RecommendationScoreBreakdown = {
  components: RecommendationFeatures;
  weights: RecommendationWeights;
  weightedComponents: RecommendationFeatures;
  penalties: Record<string, number>;
  finalScore: number;
  signals: FeatureSignals;
};

export type RecommendationResult = {
  game: GameInput;
  score: number;
  strategy: RecommendationStrategy;
  breakdown: RecommendationScoreBreakdown;
  explanation: RecommendationExplanation;
  exploration: boolean;
  confidence: number;
};

export type HistoryShownEvent = {
  gameId: string;
  shownAt: Date;
};

export type PipelineLibraryStats = {
  totalLibrary: number;
  backlogSize: number;
  completed: number;
  abandoned: number;
  unplayed: number;
};

export type PipelineInput = {
  games: GameInput[];
  preferences: UserPreferences;
  learned: LearnedPreferences;
  excludedGameIds: string[];
  sessionExcludedGameIds?: string[];
  history: HistoryShownEvent[];
  libraryStats?: PipelineLibraryStats;
  /** Force a strategy (e.g. backlog page). */
  strategy?: RecommendationStrategy;
  now?: Date;
  limit?: number;
  debug?: boolean;
};

export type BehavioralCentroid = {
  genres: Record<string, number>;
  tags: Record<string, number>;
};

export type EngineContext = {
  preferences: UserPreferences;
  learned: LearnedPreferences;
  profile: UserPreferenceProfile;
  strategy: RecommendationStrategy;
  weights: RecommendationWeights;
  centroid: BehavioralCentroid;
  historyByGame: Map<string, Date>;
  now: Date;
  libraryStats: PipelineLibraryStats;
};
