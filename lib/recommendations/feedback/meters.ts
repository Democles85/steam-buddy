import { GENRE_OPTIONS } from "@/lib/preferences/schema";
import { buildPreferenceProfile } from "@/lib/recommendations/engine/profile/build-profile";
import { GENRE_ALIASES } from "@/lib/recommendations/engine/config";
import type { PreferenceValue } from "@/lib/recommendations/engine/types";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";

import { humanizePreferenceKey } from "./genres";
import { preferenceToDisplayPercent } from "./learning";
import type { LearnedPreferences } from "./types";

export type PreferenceMeterView = {
  key: string;
  label: string;
  percent: number | null;
  weight: number;
  confidence: number;
};

export type PreferenceMetersSnapshot = {
  preferences: PreferenceMeterView[];
  difficultyPercent: number | null;
  sessionLengthPercent: number | null;
  multiplayerPercent: number | null;
  insight: string | null;
  hasAnySignals: boolean;
  /** True when Reset will clear something (feedback-only state). */
  hasResettableSignals: boolean;
};

const DISPLAY_CONFIDENCE_FLOOR = 0.18;

function meterPercent(value: PreferenceValue): number | null {
  if (value.confidence < DISPLAY_CONFIDENCE_FLOOR) return null;
  if (Math.abs(value.value) < 0.04 && value.confidence < 0.35) return null;
  return preferenceToDisplayPercent(value.value);
}

function emptyValue(): PreferenceValue {
  return { value: 0, confidence: 0 };
}

/** Aggregate profile genre keys that belong to a questionnaire genre option. */
function affinityForGenreKey(
  genres: Record<string, PreferenceValue>,
  prefKey: string,
): PreferenceValue {
  const aliases = new Set<string>([
    prefKey,
    ...(GENRE_ALIASES[prefKey] ?? []),
  ]);

  let best = emptyValue();
  let matched = 0;
  let valueSum = 0;
  let confSum = 0;

  for (const [key, pref] of Object.entries(genres)) {
    const lower = key.toLowerCase();
    const belongs =
      aliases.has(lower) ||
      (GENRE_ALIASES[lower] ?? []).some((alias) => alias === prefKey);
    if (!belongs) continue;
    matched += 1;
    valueSum += pref.value * Math.max(pref.confidence, 0.05);
    confSum += Math.max(pref.confidence, 0.05);
    if (
      pref.confidence > best.confidence ||
      (pref.confidence === best.confidence &&
        Math.abs(pref.value) > Math.abs(best.value))
    ) {
      best = pref;
    }
  }

  if (matched === 0) return emptyValue();
  if (matched === 1) return { ...best };

  return {
    value: Math.max(-1, Math.min(1, valueSum / confSum)),
    confidence: Math.min(1, confSum / matched + best.confidence * 0.15),
  };
}

/**
 * Build settings meters from the same signals the recommendation engine uses:
 * questionnaire, library playtime/completions, saved/played acceptances,
 * and learned feedback.
 */
export function buildPreferenceMeters(input: {
  preferences: UserPreferences;
  games: GameInput[];
  learned: LearnedPreferences;
  acceptedGames?: GameInput[];
  now?: Date;
}): PreferenceMetersSnapshot {
  const profile = buildPreferenceProfile({
    preferences: input.preferences,
    games: input.games,
    learned: input.learned,
    acceptedGames: input.acceptedGames,
    now: input.now,
  });

  const knownKeys = new Set<string>(GENRE_OPTIONS.map((item) => item.value));
  const preferences: PreferenceMeterView[] = GENRE_OPTIONS.map((item) => {
    const affinity = affinityForGenreKey(profile.genres, item.value);
    return {
      key: item.value,
      label: item.label,
      percent: meterPercent(affinity),
      weight: affinity.value,
      confidence: affinity.confidence,
    };
  });

  for (const [key, affinity] of Object.entries(profile.genres)) {
    if (knownKeys.has(key)) continue;
    // Skip alias keys already rolled into a GENRE_OPTION bucket.
    const canonical = Object.keys(GENRE_ALIASES).find(
      (pref) =>
        pref === key || (GENRE_ALIASES[pref] ?? []).includes(key),
    );
    if (canonical && knownKeys.has(canonical)) continue;
    if (affinity.confidence < DISPLAY_CONFIDENCE_FLOOR) continue;
    preferences.push({
      key,
      label: humanizePreferenceKey(key),
      percent: meterPercent(affinity),
      weight: affinity.value,
      confidence: affinity.confidence,
    });
  }

  const difficultyPercent = meterPercent(profile.difficulty);
  const sessionLengthPercent = meterPercent(profile.gameLength);
  const multiplayerPercent = meterPercent(profile.multiplayer);

  const strongNegative = preferences
    .filter((item) => item.weight <= -0.45 && item.percent != null)
    .sort((a, b) => a.weight - b.weight)[0];

  const strongPositive = preferences
    .filter((item) => item.weight >= 0.45 && item.percent != null)
    .sort((a, b) => b.weight - a.weight)[0];

  const hasAnySignals =
    preferences.some((item) => item.percent != null) ||
    difficultyPercent != null ||
    sessionLengthPercent != null ||
    multiplayerPercent != null;

  const learned = input.learned;
  const hasResettableSignals =
    Object.values(learned.genreWeights).some((w) => w !== 0) ||
    learned.difficultyPreference !== 0 ||
    learned.sessionLengthBias !== 0 ||
    Object.keys(learned.gameSignals).length > 0 ||
    Object.values(learned.profile?.genres ?? {}).some(
      (v) => Math.abs(v.value) > 0.05 || v.confidence > 0.05,
    );

  let insight: string | null = null;
  if (strongNegative) {
    insight = `We've noticed you tend to skip ${strongNegative.label} games, so we'll show fewer of them.`;
  } else if (strongPositive) {
    insight = `You're building a clear affinity for ${strongPositive.label} — completions, playtime, and feedback all count.`;
  }

  return {
    preferences,
    difficultyPercent,
    sessionLengthPercent,
    multiplayerPercent,
    insight,
    hasAnySignals,
    hasResettableSignals,
  };
}
