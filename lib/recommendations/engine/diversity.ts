import { diversityConfig } from "./config";
import type { RecommendationResult } from "./types";

function primaryGenre(result: RecommendationResult): string | null {
  return result.game.genres[0]?.toLowerCase() ?? null;
}

function similarityPenalty(
  a: RecommendationResult,
  b: RecommendationResult,
): number {
  const ag = new Set(a.game.genres.map((g) => g.toLowerCase()));
  const bg = b.game.genres.map((g) => g.toLowerCase());
  const overlap = bg.filter((g) => ag.has(g)).length;
  if (overlap === 0) return 0;
  return overlap * (diversityConfig.similarityPenalty / 2);
}

/**
 * Greedy diverse re-rank. Top score is protected.
 */
export function diversifyResults(
  ranked: RecommendationResult[],
  limit: number,
): RecommendationResult[] {
  if (ranked.length <= 1) return ranked.slice(0, limit);

  const selected: RecommendationResult[] = [];
  const remaining = [...ranked];

  // Always take the best first.
  selected.push(remaining.shift()!);

  while (selected.length < limit && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]!;
      const genre = primaryGenre(candidate);
      const sameGenreCount = selected.filter(
        (s) => primaryGenre(s) === genre && genre != null,
      ).length;

      let adjusted = candidate.score;
      if (sameGenreCount >= diversityConfig.maxSamePrimaryGenre) {
        adjusted -= diversityConfig.similarityPenalty * 1.5;
      }
      for (const s of selected) {
        adjusted -= similarityPenalty(s, candidate);
      }

      // Mild protection for original rank order among near-ties
      adjusted -= i * 0.01;

      if (adjusted > bestScore) {
        bestScore = adjusted;
        bestIdx = i;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]!);
  }

  return selected;
}
