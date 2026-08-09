import { freshnessConfig } from "../config";
import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100, daysBetween } from "./utils";

/**
 * 100 = never shown / fully recovered.
 * Lower when recently recommended (exponential decay).
 */
export function computeFreshness(
  game: GameInput,
  ctx: EngineContext,
): { score: number; daysSinceShown: number | null; penalty: number } {
  const shownAt = ctx.historyByGame.get(game.id);
  if (!shownAt) {
    return { score: 100, daysSinceShown: null, penalty: 0 };
  }

  const days = daysBetween(ctx.now, shownAt);
  const decay = Math.pow(0.5, days / freshnessConfig.halfLifeDays);
  const penalty = freshnessConfig.maxPenalty * decay;
  const score = clamp01to100(100 - penalty);

  return { score, daysSinceShown: days, penalty };
}
