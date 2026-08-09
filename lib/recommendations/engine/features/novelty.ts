import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100 } from "./utils";

/**
 * Familiar + slightly different scores higher than total randomness.
 */
export function computeNovelty(
  game: GameInput,
  ctx: EngineContext,
): { score: number; distance: number } {
  const { genres } = ctx.centroid;
  const keys = Object.keys(genres);
  if (keys.length === 0) {
    return { score: 55, distance: 0.5 };
  }

  let overlap = 0;
  for (const g of game.genres) {
    overlap += genres[g.toLowerCase()] ?? 0;
  }
  // High overlap → low novelty distance
  const distance = clamp01to100(100 - Math.min(1, overlap * 2.5) * 100) / 100;

  // Ideal band around 0.35–0.65 distance
  let score: number;
  if (distance < 0.15) score = 25;
  else if (distance < 0.35) score = 55 + distance * 80;
  else if (distance <= 0.65) score = 85;
  else if (distance <= 0.85) score = 70;
  else score = 40;

  if (ctx.strategy === "DISCOVERY") {
    score = clamp01to100(score + 8);
  }

  return { score: clamp01to100(score), distance };
}
