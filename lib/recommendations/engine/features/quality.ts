import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100 } from "./utils";

export function computeQuality(game: GameInput): number {
  if (game.rating == null) return 48;
  // Soft curve so 70–90 matter more than tiny differences at the top.
  return clamp01to100(20 + (game.rating / 100) * 80);
}
