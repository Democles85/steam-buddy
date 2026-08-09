import {
  applyEvidenceList,
  emptyPreferenceProfile,
} from "@/lib/recommendations/engine/profile/merge";
import { evidenceFromFeedback } from "@/lib/recommendations/engine/profile/evidence";
import type { UserPreferenceProfile } from "@/lib/recommendations/engine/types";

import { FEEDBACK_WEIGHTS, feedbackConfig } from "./config";
import { humanizePreferenceKey, resolvePreferenceGenreKeys } from "./genres";
import {
  emptyLearnedPreferences,
  type FeedbackApplicationResult,
  type FeedbackGameContext,
  type GameSignal,
  type LearnedPreferenceProfileJson,
  type LearnedPreferences,
  type RecommendationFeedbackType,
} from "./types";

export function clampPreference(value: number): number {
  return Math.min(
    feedbackConfig.preferenceMax,
    Math.max(feedbackConfig.preferenceMin, value),
  );
}

function cloneProfile(
  profile: LearnedPreferenceProfileJson | undefined,
): LearnedPreferenceProfileJson {
  const empty = emptyLearnedPreferences().profile!;
  if (!profile) return empty;
  return {
    genres: Object.fromEntries(
      Object.entries(profile.genres).map(([k, v]) => [k, { ...v }]),
    ),
    tags: Object.fromEntries(
      Object.entries(profile.tags).map(([k, v]) => [k, { ...v }]),
    ),
    difficulty: { ...profile.difficulty },
    gameLength: { ...profile.gameLength },
    multiplayer: { ...profile.multiplayer },
  };
}

function cloneLearned(source: LearnedPreferences): LearnedPreferences {
  return {
    version: 2,
    genreWeights: { ...source.genreWeights },
    difficultyPreference: source.difficultyPreference,
    sessionLengthBias: source.sessionLengthBias,
    gameSignals: Object.fromEntries(
      Object.entries(source.gameSignals).map(([id, signal]) => [
        id,
        { ...signal },
      ]),
    ),
    profile: cloneProfile(source.profile),
  };
}

function profileFromJson(
  json: LearnedPreferenceProfileJson,
): UserPreferenceProfile {
  return {
    genres: { ...json.genres },
    tags: { ...json.tags },
    difficulty: { ...json.difficulty },
    gameLength: { ...json.gameLength },
    multiplayer: { ...json.multiplayer },
  };
}

function profileToJson(
  profile: UserPreferenceProfile,
): LearnedPreferenceProfileJson {
  return {
    genres: Object.fromEntries(
      Object.entries(profile.genres).map(([k, v]) => [k, { ...v }]),
    ),
    tags: Object.fromEntries(
      Object.entries(profile.tags).map(([k, v]) => [k, { ...v }]),
    ),
    difficulty: { ...profile.difficulty },
    gameLength: { ...profile.gameLength },
    multiplayer: { ...profile.multiplayer },
  };
}

function syncV2Profile(
  learned: LearnedPreferences,
  feedbackType: RecommendationFeedbackType,
  game: FeedbackGameContext,
  now: Date,
): void {
  const evidence = evidenceFromFeedback(feedbackType, game, now);
  if (evidence.length === 0) return;

  const current = learned.profile
    ? profileFromJson(learned.profile)
    : emptyPreferenceProfile();
  learned.profile = profileToJson(applyEvidenceList(current, evidence));
  learned.version = 2;
}

function bumpGenre(
  learned: LearnedPreferences,
  key: string,
  delta: number,
): void {
  learned.genreWeights[key] = clampPreference(
    (learned.genreWeights[key] ?? 0) + delta,
  );
}

function bumpGameSignal(
  learned: LearnedPreferences,
  gameId: string,
  delta: number,
  temporaryUntil: string | null = null,
): void {
  const existing: GameSignal = learned.gameSignals[gameId] ?? {
    weight: 0,
    temporaryUntil: null,
  };
  learned.gameSignals[gameId] = {
    weight: clampPreference(existing.weight + delta),
    temporaryUntil: temporaryUntil ?? existing.temporaryUntil,
  };
}

function genreInsight(learned: LearnedPreferences): string | null {
  const strong = Object.entries(learned.genreWeights)
    .filter(([, weight]) => weight <= -0.5)
    .sort((a, b) => a[1] - b[1])[0];
  if (!strong) return null;
  return `We've noticed you tend to skip ${humanizePreferenceKey(strong[0])} games, so we'll show fewer of them.`;
}

/**
 * Pure learning step — no I/O. Applies one feedback event to learned prefs.
 * Updates legacy scalar fields and Engine 2.0 preference profile.
 */
export function applyFeedbackLearning(
  current: LearnedPreferences,
  feedbackType: RecommendationFeedbackType,
  game: FeedbackGameContext,
  now: Date = new Date(),
): FeedbackApplicationResult {
  const learned = cloneLearned(current);
  let userGameStatus: FeedbackApplicationResult["userGameStatus"] = null;
  let insight: string | null = null;
  let dismissHistory = false;
  let sessionExclude = true;

  switch (feedbackType) {
    case "NOT_INTERESTED": {
      bumpGameSignal(learned, game.id, FEEDBACK_WEIGHTS.NOT_INTERESTED);
      learned.gameSignals[game.id] = {
        weight: clampPreference(FEEDBACK_WEIGHTS.NOT_INTERESTED),
        temporaryUntil: null,
      };
      userGameStatus = "NOT_INTERESTED";
      dismissHistory = true;
      insight = "Noted — we'll avoid recommending this game.";
      break;
    }
    case "COMPLETED": {
      bumpGameSignal(learned, game.id, FEEDBACK_WEIGHTS.COMPLETED);
      userGameStatus = "COMPLETED";
      dismissHistory = true;
      insight = "Got it — finished games stay in your library, but we'll skip them for picks.";
      break;
    }
    case "GENRE_DISLIKE": {
      const keys = resolvePreferenceGenreKeys([...game.genres, ...game.tags]);
      const primary = FEEDBACK_WEIGHTS.GENRE_DISLIKE;
      if (keys[0]) bumpGenre(learned, keys[0], primary);
      if (keys[1]) {
        bumpGenre(
          learned,
          keys[1],
          primary * feedbackConfig.genreDislikeSecondaryFactor,
        );
      }
      if (keys[2]) {
        bumpGenre(
          learned,
          keys[2],
          primary * feedbackConfig.genreDislikeTertiaryFactor,
        );
      }
      bumpGameSignal(learned, game.id, -0.15);
      insight = genreInsight(learned) ?? "We'll lean away from similar genres for a bit.";
      break;
    }
    case "TOO_LONG": {
      learned.sessionLengthBias = clampPreference(
        learned.sessionLengthBias + FEEDBACK_WEIGHTS.TOO_LONG,
      );
      bumpGameSignal(learned, game.id, -0.1);
      insight =
        "We'll try shorter experiences for a while — this isn't a permanent dislike.";
      break;
    }
    case "TOO_DIFFICULT": {
      learned.difficultyPreference = clampPreference(
        learned.difficultyPreference + FEEDBACK_WEIGHTS.TOO_DIFFICULT,
      );
      bumpGameSignal(learned, game.id, -0.15);
      insight = "We'll ease off tougher picks for now.";
      break;
    }
    case "NOT_IN_MOOD": {
      const until = new Date(
        now.getTime() + feedbackConfig.notInMoodDays * 24 * 60 * 60 * 1000,
      );
      bumpGameSignal(learned, game.id, 0, until.toISOString());
      learned.gameSignals[game.id] = {
        weight: learned.gameSignals[game.id]?.weight ?? 0,
        temporaryUntil: until.toISOString(),
      };
      dismissHistory = false;
      insight = "No worries — we can revisit this another day.";
      break;
    }
    case "ALREADY_PLAYED": {
      bumpGameSignal(learned, game.id, FEEDBACK_WEIGHTS.ALREADY_PLAYED);
      insight = "Thanks — we'll deprioritize this for a while.";
      break;
    }
    case "TRIED_BEFORE": {
      bumpGameSignal(learned, game.id, FEEDBACK_WEIGHTS.TRIED_BEFORE);
      insight = "Understood — we'll give it lower priority unless you ask again.";
      break;
    }
    case "OTHER": {
      insight = "Noted — let's try something else.";
      break;
    }
    case "LIKED":
    case "PLAYED":
    case "SAVED": {
      bumpGameSignal(learned, game.id, FEEDBACK_WEIGHTS[feedbackType]);
      sessionExclude = false;
      dismissHistory = false;
      break;
    }
    default: {
      break;
    }
  }

  syncV2Profile(learned, feedbackType, game, now);

  return {
    learned,
    userGameStatus,
    insight,
    dismissHistory,
    sessionExclude,
  };
}

export function isTemporarilyExcluded(
  learned: LearnedPreferences,
  gameId: string,
  now: Date = new Date(),
): boolean {
  const signal = learned.gameSignals[gameId];
  if (!signal?.temporaryUntil) return false;
  return new Date(signal.temporaryUntil).getTime() > now.getTime();
}

export function isHardExcludedByLearned(
  learned: LearnedPreferences,
  gameId: string,
): boolean {
  const weight = learned.gameSignals[gameId]?.weight ?? 0;
  return weight <= -0.95;
}

export function pruneExpiredTemporarySignals(
  learned: LearnedPreferences,
  now: Date = new Date(),
): LearnedPreferences {
  const next = cloneLearned(learned);
  for (const [gameId, signal] of Object.entries(next.gameSignals)) {
    if (
      signal.temporaryUntil &&
      new Date(signal.temporaryUntil).getTime() <= now.getTime()
    ) {
      next.gameSignals[gameId] = {
        weight: signal.weight,
        temporaryUntil: null,
      };
    }
  }
  return next;
}

export function resetLearnedPreferences(): LearnedPreferences {
  return emptyLearnedPreferences();
}

/** Convert stored -1..1 weights into display percentages (0–100). */
export function preferenceToDisplayPercent(weight: number): number {
  return Math.round(((weight + 1) / 2) * 100);
}
