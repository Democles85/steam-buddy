export type Mood =
  | "relaxing"
  | "challenging"
  | "story"
  | "addictive"
  | "any";

export type SessionLength =
  | "under_30"
  | "30_60"
  | "60_120"
  | "over_120"
  | "any";

export type MultiplayerPreference = "single" | "multi" | "either";

export type UserPreferences = {
  mood: Mood;
  sessionLength: SessionLength;
  multiplayer: MultiplayerPreference;
  genres: string[];
  surpriseMe: boolean;
};

export type UserGameStatus =
  | "UNPLAYED"
  | "PLAYING"
  | "COMPLETED"
  | "ABANDONED"
  | "NOT_INTERESTED";

export type GameInput = {
  id: string;
  name: string;
  genres: string[];
  tags: string[];
  rating: number | null;
  playtimeMinutes: number;
  lastPlayedAt: Date | null;
  /** When first tracked in Steam Buddy (user_games.created_at), if loaded. */
  addedAt?: Date | null;
  releaseDate?: Date | null;
  isMultiplayer: boolean | null;
  estimatedSessionMinutes: number | null;
  coverUrl: string | null;
  steamAppId: number;
  status?: UserGameStatus;
};

export type LearnedPreferences = {
  genreWeights: Record<string, number>;
  difficultyPreference: number;
  sessionLengthBias: number;
  gameSignals: Record<
    string,
    { weight: number; temporaryUntil: string | null }
  >;
};

export type RecommendationMode = "default" | "backlog";

export type RecommendationStrategy =
  | "BALANCED"
  | "BACKLOG"
  | "REDISCOVERY"
  | "DISCOVERY"
  | "COMFORT"
  | "CHALLENGE";

export type RecommendationHistoryEvent = {
  gameId: string;
  shownAt: Date;
};

export type RecommendationLibraryStats = {
  totalLibrary: number;
  backlogSize: number;
  completed: number;
  abandoned: number;
  unplayed: number;
};

export type RecommendationContext = {
  preferences: UserPreferences;
  excludedGameIds: string[];
  recentlyRecommendedGameIds: string[];
  /** Session-level rejects so the same game never loops immediately. */
  sessionExcludedGameIds?: string[];
  learned?: LearnedPreferences;
  now?: Date;
  /**
   * `backlog` asks “what should I finally play from my backlog?”
   * Candidates are limited to actionable backlog games (not completed / not interested).
   */
  mode?: RecommendationMode;
  /** Explicit engine strategy override. */
  strategy?: RecommendationStrategy;
  /** Full shown history for freshness decay. */
  history?: RecommendationHistoryEvent[];
  libraryStats?: RecommendationLibraryStats;
};

export type ScoreBreakdown = {
  genre: number;
  tag: number;
  mood: number;
  sessionLength: number;
  multiplayer: number;
  rating: number;
  playtime: number;
  recentlyPlayedPenalty: number;
  recentlyRecommendedPenalty: number;
  learnedFeedback: number;
};

/** Factual signals captured during scoring — never invented later. */
export type ScoreSignals = {
  matchedGenreLabels: string[];
  matchedMood: Mood | null;
  sessionLengthMatched: boolean;
  sessionLengthPreference: SessionLength | null;
  multiplayerMatched: boolean;
  multiplayerPreference: MultiplayerPreference | null;
  daysSinceLastPlayed: number | null;
  playtimeMinutes: number;
  rating: number | null;
};

export type RecommendationReasonType =
  | "GENRE_MATCH"
  | "TAG_MATCH"
  | "MOOD_MATCH"
  | "SESSION_LENGTH"
  | "MULTIPLAYER_MATCH"
  | "NOT_RECENTLY_PLAYED"
  | "LOW_PLAYTIME"
  | "HIGH_RATING"
  | "BACKLOG"
  | "OTHER";

export type RecommendationReason = {
  type: RecommendationReasonType;
  title: string;
  description: string;
  weight: number;
  priority: number;
};

export type RecommendationExplanation = {
  reasons: RecommendationReason[];
  summary: string;
  confidence: number;
};

export type RecommendationExplanationContext = {
  game: GameInput;
  preferences: UserPreferences;
  breakdown: ScoreBreakdown;
  signals: ScoreSignals;
  now?: Date;
};

export type ScoredRecommendation = {
  game: GameInput;
  score: number;
  breakdown: ScoreBreakdown;
  signals: ScoreSignals;
  explanation: RecommendationExplanation;
  /** Engine 2.0 strategy used for this pick. */
  strategy?: RecommendationStrategy;
  /** Engine 2.0 feature components (for persistence / debug). */
  scoring?: {
    components: Record<string, number>;
    finalScore: number;
    exploration?: boolean;
  };
};
