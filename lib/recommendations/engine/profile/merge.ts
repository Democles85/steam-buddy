import { evidenceWeights, profileConfig } from "../config";
import type {
  PreferenceEvidence,
  PreferenceValue,
  UserPreferenceProfile,
} from "../types";

export function emptyPreferenceValue(): PreferenceValue {
  return { value: 0, confidence: 0 };
}

export function emptyPreferenceProfile(): UserPreferenceProfile {
  return {
    genres: {},
    tags: {},
    difficulty: emptyPreferenceValue(),
    gameLength: emptyPreferenceValue(),
    multiplayer: emptyPreferenceValue(),
  };
}

function clampValue(value: number): number {
  return Math.min(
    profileConfig.valueMax,
    Math.max(profileConfig.valueMin, value),
  );
}

function clampConfidence(value: number): number {
  return Math.min(
    profileConfig.confidenceMax,
    Math.max(profileConfig.confidenceMin, value),
  );
}

/**
 * Bayesian-ish running average with source weighting and diminishing returns.
 */
export function mergeEvidenceIntoValue(
  current: PreferenceValue,
  evidence: PreferenceEvidence,
  priorHits = 0,
): PreferenceValue {
  const sourceWeight = evidenceWeights[evidence.source] ?? 0.5;
  const diminish =
    priorHits <= 0
      ? 1
      : Math.pow(profileConfig.diminishingFactor, Math.min(priorHits, 8));
  const weight = sourceWeight * evidence.confidence * diminish;

  if (weight <= 0) return current;

  const totalConf = current.confidence + weight;
  const nextValue =
    totalConf <= 0
      ? 0
      : (current.value * current.confidence + evidence.signal * weight) /
        totalConf;

  let confidence = clampConfidence(1 - Math.exp(-totalConf));
  if (evidence.source === "EXPLICIT_PREFERENCE") {
    confidence = Math.max(confidence, profileConfig.explicitConfidenceFloor);
  }

  // Explicit prefs resist being wiped by weak contradictory behavior.
  if (
    evidence.source !== "EXPLICIT_PREFERENCE" &&
    current.confidence >= profileConfig.explicitConfidenceFloor &&
    Math.sign(current.value) !== 0 &&
    Math.sign(evidence.signal) !== Math.sign(current.value) &&
    weight < current.confidence * 0.35
  ) {
    return {
      value: clampValue(current.value * 0.97 + nextValue * 0.03),
      confidence: current.confidence,
    };
  }

  return {
    value: clampValue(nextValue),
    confidence,
  };
}

export function applyEvidenceList(
  profile: UserPreferenceProfile,
  evidence: PreferenceEvidence[],
): UserPreferenceProfile {
  const next = {
    genres: { ...profile.genres },
    tags: { ...profile.tags },
    difficulty: { ...profile.difficulty },
    gameLength: { ...profile.gameLength },
    multiplayer: { ...profile.multiplayer },
  };

  const hitCounts = new Map<string, number>();

  const sorted = [...evidence].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime(),
  );

  for (const item of sorted) {
    const bucketKey = `${item.dimension}:${item.key}`;
    const hits = hitCounts.get(bucketKey) ?? 0;

    if (item.dimension === "genre") {
      next.genres[item.key] = mergeEvidenceIntoValue(
        next.genres[item.key] ?? emptyPreferenceValue(),
        item,
        hits,
      );
    } else if (item.dimension === "tag") {
      next.tags[item.key] = mergeEvidenceIntoValue(
        next.tags[item.key] ?? emptyPreferenceValue(),
        item,
        hits,
      );
    } else if (item.dimension === "difficulty") {
      next.difficulty = mergeEvidenceIntoValue(next.difficulty, item, hits);
    } else if (item.dimension === "gameLength") {
      next.gameLength = mergeEvidenceIntoValue(next.gameLength, item, hits);
    } else if (item.dimension === "multiplayer") {
      next.multiplayer = mergeEvidenceIntoValue(next.multiplayer, item, hits);
    }

    hitCounts.set(bucketKey, hits + 1);
  }

  return next;
}
