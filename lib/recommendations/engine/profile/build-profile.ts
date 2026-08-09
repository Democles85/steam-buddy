import type { LearnedPreferences } from "@/lib/recommendations/feedback/types";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";

import { applyEvidenceList, emptyPreferenceProfile } from "./merge";
import {
  evidenceFromAcceptedGames,
  evidenceFromExplicitPreferences,
  evidenceFromLibraryGames,
} from "./evidence";
import type { UserPreferenceProfile } from "../types";

/**
 * Build a preference profile once per recommendation request.
 * Combines explicit prefs + library behavior + acceptances. Learned
 * genre weights seed the profile without double-applying playtime
 * (library evidence already covers playtime; learned weights capture feedback).
 */
export function buildPreferenceProfile(input: {
  preferences: UserPreferences;
  games: GameInput[];
  learned: LearnedPreferences;
  /** Games the user saved or marked played from recommendations. */
  acceptedGames?: GameInput[];
  now?: Date;
}): UserPreferenceProfile {
  const now = input.now ?? new Date();
  let profile = emptyPreferenceProfile();

  const evidence = [
    ...evidenceFromExplicitPreferences(input.preferences, now),
    ...evidenceFromLibraryGames(input.games, now),
    ...evidenceFromAcceptedGames(input.acceptedGames ?? [], now),
  ];

  profile = applyEvidenceList(profile, evidence);

  const learnedEvidence = [];
  const stored = input.learned.profile;
  const useStoredProfile =
    input.learned.version === 2 &&
    stored &&
    (Object.keys(stored.genres).length > 0 ||
      Object.keys(stored.tags).length > 0 ||
      stored.difficulty.confidence > 0.05 ||
      stored.gameLength.confidence > 0.05 ||
      stored.multiplayer.confidence > 0.05);

  if (useStoredProfile && stored) {
    for (const [key, value] of Object.entries(stored.genres)) {
      if (Math.abs(value.value) < 0.05 && value.confidence < 0.05) continue;
      learnedEvidence.push({
        dimension: "genre" as const,
        key,
        signal: value.value,
        confidence: Math.max(0.05, value.confidence),
        source: "RECOMMENDATION_FEEDBACK" as const,
        timestamp: now,
      });
    }
    for (const [key, value] of Object.entries(stored.tags)) {
      if (Math.abs(value.value) < 0.05 && value.confidence < 0.05) continue;
      learnedEvidence.push({
        dimension: "tag" as const,
        key,
        signal: value.value,
        confidence: Math.max(0.05, value.confidence),
        source: "RECOMMENDATION_FEEDBACK" as const,
        timestamp: now,
      });
    }
    if (stored.difficulty.confidence > 0.05) {
      learnedEvidence.push({
        dimension: "difficulty" as const,
        key: "difficulty",
        signal: stored.difficulty.value,
        confidence: stored.difficulty.confidence,
        source: "RECOMMENDATION_FEEDBACK" as const,
        timestamp: now,
      });
    }
    if (stored.gameLength.confidence > 0.05) {
      learnedEvidence.push({
        dimension: "gameLength" as const,
        key: "gameLength",
        signal: stored.gameLength.value,
        confidence: stored.gameLength.confidence,
        source: "RECOMMENDATION_FEEDBACK" as const,
        timestamp: now,
      });
    }
    if (stored.multiplayer.confidence > 0.05) {
      learnedEvidence.push({
        dimension: "multiplayer" as const,
        key: "multiplayer",
        signal: stored.multiplayer.value,
        confidence: stored.multiplayer.confidence,
        source: "RECOMMENDATION_FEEDBACK" as const,
        timestamp: now,
      });
    }
  }

  // Always fold legacy scalar biases (v1 JSON + ongoing genreWeights bumps).
  for (const [key, weight] of Object.entries(input.learned.genreWeights)) {
    if (Math.abs(weight) < 0.05) continue;
    // Skip when the v2 profile already carries this key (avoid double-count).
    if (useStoredProfile && stored?.genres[key]?.confidence > 0.05) continue;
    learnedEvidence.push({
      dimension: "genre" as const,
      key,
      signal: weight,
      confidence: Math.min(0.8, Math.abs(weight)),
      source: "RECOMMENDATION_FEEDBACK" as const,
      timestamp: now,
    });
  }
  if (
    Math.abs(input.learned.difficultyPreference) > 0.05 &&
    !(useStoredProfile && (stored?.difficulty.confidence ?? 0) > 0.05)
  ) {
    learnedEvidence.push({
      dimension: "difficulty" as const,
      key: "difficulty",
      signal: input.learned.difficultyPreference,
      confidence: Math.min(0.75, Math.abs(input.learned.difficultyPreference)),
      source: "RECOMMENDATION_FEEDBACK" as const,
      timestamp: now,
    });
  }
  if (
    Math.abs(input.learned.sessionLengthBias) > 0.05 &&
    !(useStoredProfile && (stored?.gameLength.confidence ?? 0) > 0.05)
  ) {
    learnedEvidence.push({
      dimension: "gameLength" as const,
      key: "gameLength",
      signal: input.learned.sessionLengthBias,
      confidence: Math.min(0.75, Math.abs(input.learned.sessionLengthBias)),
      source: "RECOMMENDATION_FEEDBACK" as const,
      timestamp: now,
    });
  }

  if (learnedEvidence.length > 0) {
    profile = applyEvidenceList(profile, learnedEvidence);
  }

  return profile;
}

export function profileConfidence(profile: UserPreferenceProfile): number {
  const genreConfs = Object.values(profile.genres).map((v) => v.confidence);
  const avg =
    genreConfs.length === 0
      ? 0
      : genreConfs.reduce((a, b) => a + b, 0) / genreConfs.length;
  return Math.min(
    1,
    avg * 0.7 +
      profile.difficulty.confidence * 0.1 +
      profile.gameLength.confidence * 0.1 +
      profile.multiplayer.confidence * 0.1,
  );
}
