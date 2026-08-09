import { GENRE_ALIASES } from "../config";
import type { PreferenceValue, UserPreferenceProfile } from "../types";
import type { GameInput } from "@/lib/recommendations/types";

export function clamp01to100(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function expandPreferredKeys(keys: string[]): Set<string> {
  const out = new Set<string>();
  for (const key of keys) {
    const lower = key.toLowerCase();
    out.add(lower);
    for (const alias of GENRE_ALIASES[lower] ?? []) out.add(alias);
  }
  return out;
}

export function profileEntries(
  map: Record<string, PreferenceValue>,
  minConfidence = 0.15,
): Array<[string, PreferenceValue]> {
  return Object.entries(map).filter(([, v]) => v.confidence >= minConfidence);
}

export function weightedPreferenceMatch(
  profileMap: Record<string, PreferenceValue>,
  gameKeys: string[],
): { score: number; matched: string[] } {
  const entries = profileEntries(profileMap);
  if (entries.length === 0 || gameKeys.length === 0) {
    return { score: 50, matched: [] };
  }

  const gameSet = new Set(gameKeys.map((k) => k.toLowerCase()));
  let positive = 0;
  let negative = 0;
  let weightSum = 0;
  const matched: string[] = [];

  for (const [key, pref] of entries) {
    const w = pref.confidence;
    weightSum += w;
    if (gameSet.has(key) || [...gameSet].some((g) => expandPreferredKeys([key]).has(g))) {
      if (pref.value >= 0) {
        positive += pref.value * w;
        matched.push(key);
      } else {
        negative += Math.abs(pref.value) * w;
      }
    }
  }

  if (weightSum <= 0) return { score: 50, matched: [] };

  // 50 neutral baseline; positives lift, negatives on matched disliked keys cut.
  const raw = 50 + (positive / weightSum) * 50 - (negative / weightSum) * 55;
  return { score: clamp01to100(raw), matched };
}

export function sessionLengthRange(
  pref: string,
): [number, number] | null {
  switch (pref) {
    case "under_30":
      return [0, 30];
    case "30_60":
      return [30, 60];
    case "60_120":
      return [60, 120];
    case "over_120":
      return [120, 10_000];
    default:
      return null;
  }
}

export function daysBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24);
}

export function gameSlugs(game: GameInput): string[] {
  return [...game.genres, ...game.tags].map((s) => s.toLowerCase());
}

export function averageProfileConfidence(profile: UserPreferenceProfile): number {
  const values = [
    ...Object.values(profile.genres),
    ...Object.values(profile.tags),
    profile.difficulty,
    profile.gameLength,
    profile.multiplayer,
  ];
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v.confidence, 0) / values.length;
}
