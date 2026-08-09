export type RecommendationFeedbackType =
  | "ALREADY_PLAYED"
  | "COMPLETED"
  | "NOT_INTERESTED"
  | "GENRE_DISLIKE"
  | "TOO_LONG"
  | "TOO_DIFFICULT"
  | "NOT_IN_MOOD"
  | "TRIED_BEFORE"
  | "OTHER"
  | "LIKED"
  | "PLAYED"
  | "SAVED";

export type UserGameStatus =
  | "UNPLAYED"
  | "PLAYING"
  | "COMPLETED"
  | "ABANDONED"
  | "NOT_INTERESTED";

export type GameSignal = {
  weight: number;
  temporaryUntil: string | null;
};

export type PreferenceValueJson = {
  value: number;
  confidence: number;
};

export type LearnedPreferenceProfileJson = {
  genres: Record<string, PreferenceValueJson>;
  tags: Record<string, PreferenceValueJson>;
  difficulty: PreferenceValueJson;
  gameLength: PreferenceValueJson;
  multiplayer: PreferenceValueJson;
};

export type LearnedPreferences = {
  version?: 1 | 2;
  genreWeights: Record<string, number>;
  difficultyPreference: number;
  sessionLengthBias: number;
  gameSignals: Record<string, GameSignal>;
  /** Engine 2.0 preference profile (optional; rebuilt from evidence when absent). */
  profile?: LearnedPreferenceProfileJson;
};

export type FeedbackGameContext = {
  id: string;
  genres: string[];
  tags: string[];
  estimatedSessionMinutes: number | null;
  playtimeMinutes: number;
};

export type FeedbackApplicationResult = {
  learned: LearnedPreferences;
  /** Hard status update for the user's library row, if any. */
  userGameStatus: UserGameStatus | null;
  /** Soft note for UI transparency (never absolute claims). */
  insight: string | null;
  /** Whether this feedback should permanently dismiss the history row. */
  dismissHistory: boolean;
  /** Whether the game should be excluded for the rest of this session. */
  sessionExclude: boolean;
};

export function emptyLearnedPreferences(): LearnedPreferences {
  return {
    version: 2,
    genreWeights: {},
    difficultyPreference: 0,
    sessionLengthBias: 0,
    gameSignals: {},
    profile: {
      genres: {},
      tags: {},
      difficulty: { value: 0, confidence: 0 },
      gameLength: { value: 0, confidence: 0 },
      multiplayer: { value: 0, confidence: 0 },
    },
  };
}
