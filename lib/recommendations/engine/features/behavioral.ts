import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100 } from "./utils";

export function computeBehavioralFit(
  game: GameInput,
  ctx: EngineContext,
): number {
  const { genres, tags } = ctx.centroid;
  const genreKeys = Object.keys(genres);
  if (genreKeys.length === 0) return 50;

  let genreScore = 0;
  for (const g of game.genres) {
    genreScore += genres[g.toLowerCase()] ?? 0;
  }
  // Normalize roughly: top affinity ~0.3–0.5 for focused libraries
  genreScore = Math.min(1, genreScore * 2.2) * 100;

  let tagScore = 50;
  if (Object.keys(tags).length > 0) {
    let t = 0;
    for (const tag of game.tags) {
      t += tags[tag.toLowerCase()] ?? 0;
    }
    tagScore = Math.min(1, t * 3) * 100;
  }

  // Completing similar games is already in profile; here reward behavioral overlap only.
  return clamp01to100(genreScore * 0.7 + tagScore * 0.3);
}
