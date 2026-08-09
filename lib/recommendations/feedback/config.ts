import type { RecommendationFeedbackType } from "./types";

/** Soft-score multipliers applied from learned preference weights (-1..1). */
export const LEARNED_SCORE_SCALE = {
  genre: 18,
  difficulty: 12,
  sessionLength: 14,
  game: 22,
} as const;

/** Per-event learning deltas (accumulated, then clamped). */
export const FEEDBACK_WEIGHTS: Record<RecommendationFeedbackType, number> = {
  NOT_INTERESTED: -1.0,
  GENRE_DISLIKE: -0.25,
  TOO_DIFFICULT: -0.5,
  TOO_LONG: -0.4,
  TRIED_BEFORE: -0.3,
  ALREADY_PLAYED: -0.2,
  COMPLETED: -1.0,
  NOT_IN_MOOD: 0,
  OTHER: 0,
  // Positive hooks for future UI — unused by "Not this" for now.
  LIKED: 0.4,
  PLAYED: 0.2,
  SAVED: 0.3,
};

export const feedbackConfig = {
  preferenceMin: -1,
  preferenceMax: 1,
  /** Secondary/tertiary genre penalties relative to primary GENRE_DISLIKE step. */
  genreDislikeSecondaryFactor: 0.4,
  genreDislikeTertiaryFactor: 0.2,
  notInMoodDays: 7,
  /** Soft length threshold (minutes) for TOO_LONG scoring influence. */
  longSessionMinutes: 120,
  /** Tags treated as difficulty signals when applying difficulty preference. */
  difficultTags: [
    "difficult",
    "hardcore",
    "souls-like",
    "roguelike",
    "competitive",
  ],
} as const;

/** Reasons for rejecting a recommendation — completion is a separate primary action. */
export const FEEDBACK_OPTIONS: ReadonlyArray<{
  type: Exclude<
    RecommendationFeedbackType,
    "LIKED" | "PLAYED" | "SAVED" | "COMPLETED"
  >;
  label: string;
  allowNote?: boolean;
}> = [
  { type: "ALREADY_PLAYED", label: "I've already played it" },
  { type: "NOT_INTERESTED", label: "I'm not interested in this game" },
  { type: "GENRE_DISLIKE", label: "I don't like this genre" },
  { type: "TOO_LONG", label: "It's too long" },
  { type: "TOO_DIFFICULT", label: "It's too difficult" },
  { type: "NOT_IN_MOOD", label: "Not in the mood for this" },
  { type: "TRIED_BEFORE", label: "I've tried it before" },
  { type: "OTHER", label: "Something else", allowNote: true },
];
