import { explorationConfig } from "./config";
import type { RecommendationResult } from "./types";

/**
 * Replace the last slot with a controlled exploration candidate when useful.
 * Deterministic: pick highest-scoring eligible unused game by novelty.
 */
export function applyExploration(input: {
  selected: RecommendationResult[];
  pool: RecommendationResult[];
  limit: number;
}): RecommendationResult[] {
  const { selected, pool, limit } = input;
  if (limit < 2 || selected.length === 0) return selected;

  const exploreSlots = Math.max(
    1,
    Math.round(limit * explorationConfig.percentage),
  );
  if (exploreSlots <= 0) return selected;

  const selectedIds = new Set(selected.map((r) => r.game.id));
  const explorers = pool
    .filter(
      (r) =>
        !selectedIds.has(r.game.id) &&
        r.breakdown.components.preferenceFit * 0.5 +
          r.breakdown.components.contextualFit * 0.5 >=
          explorationConfig.minimumCompatibility &&
        r.breakdown.components.novelty >= 60,
    )
    .sort((a, b) => {
      const na = a.breakdown.components.novelty;
      const nb = b.breakdown.components.novelty;
      if (nb !== na) return nb - na;
      return b.score - a.score || a.game.id.localeCompare(b.game.id);
    });

  if (explorers.length === 0) return selected;

  const next = [...selected];
  for (let i = 0; i < exploreSlots && i < explorers.length; i++) {
    const explorer = {
      ...explorers[i]!,
      exploration: true,
    };
    // Replace from the end (lowest confidence slots).
    const replaceAt = next.length - 1 - i;
    if (replaceAt <= 0) break;
    if (next[replaceAt] && next[replaceAt]!.score - explorer.score > 25) {
      continue;
    }
    next[replaceAt] = explorer;
  }

  return next;
}
