import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";

import { hardFilterCandidates } from "./engine/filters";
import type { GameInput, RecommendationContext } from "./types";

/** Hard filters — delegates to Engine 2.0. */
export function filterCandidates(
  games: GameInput[],
  context: RecommendationContext,
): GameInput[] {
  return hardFilterCandidates(games, {
    preferences: context.preferences,
    learned: context.learned ?? emptyLearnedPreferences(),
    excludedGameIds: context.excludedGameIds,
    sessionExcludedGameIds: context.sessionExcludedGameIds,
    strategy:
      context.strategy ??
      (context.mode === "backlog" ? "BACKLOG" : "BALANCED"),
    now: context.now ?? new Date(),
  });
}
