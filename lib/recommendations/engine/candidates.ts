import { CANDIDATE_POOL_SIZE } from "./config";
import type { GameInput } from "@/lib/recommendations/types";

/**
 * Cap the scoring pool. Prefer unplayed / low playtime / higher rating first.
 */
export function selectCandidatePool(
  games: GameInput[],
  limit = CANDIDATE_POOL_SIZE,
): GameInput[] {
  if (games.length <= limit) return games;

  return [...games]
    .sort((a, b) => {
      const score = (game: GameInput) => {
        const unplayed = game.playtimeMinutes === 0 ? 30 : 0;
        const low = game.playtimeMinutes > 0 && game.playtimeMinutes < 120 ? 12 : 0;
        const rating = game.rating ?? 40;
        return unplayed + low + rating / 5;
      };
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    })
    .slice(0, limit);
}
