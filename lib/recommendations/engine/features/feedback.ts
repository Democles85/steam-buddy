import {
  isHardExcludedByLearned,
  isTemporarilyExcluded,
} from "@/lib/recommendations/feedback/learning";
import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100 } from "./utils";

export function computeFeedbackFit(
  game: GameInput,
  ctx: EngineContext,
): number {
  if (isHardExcludedByLearned(ctx.learned, game.id)) return 0;
  if (isTemporarilyExcluded(ctx.learned, game.id, ctx.now)) return 0;

  const signal = ctx.learned.gameSignals[game.id];
  if (!signal) return 100;

  // Soft negative weights reduce fit; mild positives (rare) boost slightly.
  if (signal.weight >= 0) {
    return clamp01to100(100 + signal.weight * 10);
  }

  return clamp01to100(100 + signal.weight * 70);
}
