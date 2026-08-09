import { profileConfig } from "./config";
import type { BehavioralCentroid } from "./types";
import type { GameInput } from "@/lib/recommendations/types";

/** Playtime-weighted genre/tag centroid — used only for behavioralFit/novelty. */
export function buildBehavioralCentroid(games: GameInput[]): BehavioralCentroid {
  const genres: Record<string, number> = {};
  const tags: Record<string, number> = {};
  let total = 0;

  for (const game of games) {
    const weight =
      game.playtimeMinutes >= profileConfig.meaningfulPlayMinutes
        ? Math.sqrt(game.playtimeMinutes)
        : game.playtimeMinutes > 0
          ? Math.sqrt(game.playtimeMinutes) * 0.4
          : 0;
    if (weight <= 0) continue;
    total += weight;
    for (const genre of game.genres) {
      const key = genre.toLowerCase();
      genres[key] = (genres[key] ?? 0) + weight;
    }
    for (const tag of game.tags.slice(0, 10)) {
      const key = tag.toLowerCase();
      tags[key] = (tags[key] ?? 0) + weight;
    }
  }

  if (total <= 0) return { genres: {}, tags: {} };

  for (const key of Object.keys(genres)) {
    genres[key] = genres[key]! / total;
  }
  for (const key of Object.keys(tags)) {
    tags[key] = tags[key]! / total;
  }

  return { genres, tags };
}

export function cosineSparse(
  a: Record<string, number>,
  bKeys: string[],
): number {
  if (bKeys.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const value of Object.values(a)) {
    normA += value * value;
  }
  for (const key of bKeys) {
    const av = a[key.toLowerCase()] ?? 0;
    dot += av;
    normB += 1;
  }
  if (normA <= 0 || normB <= 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
