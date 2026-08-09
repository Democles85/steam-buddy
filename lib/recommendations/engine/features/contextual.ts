import { MOOD_CONFLICT_MAP, MOOD_TAG_MAP } from "../config";
import type { EngineContext, FeatureSignals } from "../types";
import type { GameInput, Mood } from "@/lib/recommendations/types";
import { clamp01to100, gameSlugs, sessionLengthRange } from "./utils";

export function computeContextualFit(
  game: GameInput,
  ctx: EngineContext,
): {
  score: number;
  matchedMood: Mood | null;
  moodConflict: boolean;
  sessionLengthMatched: boolean;
  multiplayerMatched: boolean;
} {
  const prefs = ctx.preferences;
  let moodScore = 70;
  let matchedMood: Mood | null = null;
  let moodConflict = false;

  if (prefs.mood !== "any") {
    const slugs = gameSlugs(game);
    const positive = new Set(MOOD_TAG_MAP[prefs.mood] ?? []);
    const conflicts = new Set(MOOD_CONFLICT_MAP[prefs.mood] ?? []);
    const hasConflict = slugs.some((s) => conflicts.has(s));
    const hasPositive = slugs.some((s) => positive.has(s));

    if (hasConflict) {
      moodConflict = true;
      moodScore = 8;
      matchedMood = null;
    } else if (hasPositive) {
      moodScore = 92;
      matchedMood = prefs.mood;
    } else {
      moodScore = 35;
    }
  }

  let sessionScore = 70;
  let sessionLengthMatched = false;
  const range = sessionLengthRange(prefs.sessionLength);
  if (range && game.estimatedSessionMinutes != null) {
    const [min, max] = range;
    if (
      game.estimatedSessionMinutes >= min &&
      game.estimatedSessionMinutes <= max
    ) {
      sessionScore = 95;
      sessionLengthMatched = true;
    } else {
      const distance =
        game.estimatedSessionMinutes < min
          ? min - game.estimatedSessionMinutes
          : game.estimatedSessionMinutes - max;
      sessionScore = clamp01to100(70 - distance / 2);
    }
  } else if (prefs.sessionLength !== "any") {
    sessionScore = 45;
  }

  let mpScore = 70;
  let multiplayerMatched = false;
  if (prefs.multiplayer === "either") {
    mpScore = 75;
  } else if (game.isMultiplayer === null) {
    mpScore = 60;
  } else if (
    (prefs.multiplayer === "single" && !game.isMultiplayer) ||
    (prefs.multiplayer === "multi" && game.isMultiplayer)
  ) {
    mpScore = 95;
    multiplayerMatched = true;
  } else {
    mpScore = 5;
  }

  const score = clamp01to100(
    moodScore * 0.45 + sessionScore * 0.3 + mpScore * 0.25,
  );

  return {
    score,
    matchedMood,
    moodConflict,
    sessionLengthMatched,
    multiplayerMatched,
  };
}

export function applyContextualSignals(
  partial: ReturnType<typeof computeContextualFit>,
  prefs: EngineContext["preferences"],
  signals: FeatureSignals,
): void {
  signals.matchedMood = partial.matchedMood;
  signals.moodConflict = partial.moodConflict;
  signals.sessionLengthMatched = partial.sessionLengthMatched;
  signals.sessionLengthPreference =
    prefs.sessionLength !== "any" ? prefs.sessionLength : null;
  signals.multiplayerMatched = partial.multiplayerMatched;
  signals.multiplayerPreference =
    prefs.multiplayer !== "either" ? prefs.multiplayer : null;
}
