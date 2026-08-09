import { classifyGame } from "@/lib/backlog/classify";
import {
  isHardExcludedByLearned,
  isTemporarilyExcluded,
} from "@/lib/recommendations/feedback/learning";
import type { GameInput } from "@/lib/recommendations/types";
import type { LearnedPreferences } from "@/lib/recommendations/feedback/types";
import type { RecommendationStrategy } from "./types";
import type { UserPreferences } from "@/lib/recommendations/types";

const HARD_STATUS = new Set(["COMPLETED", "NOT_INTERESTED"]);

export function hardFilterCandidates(
  games: GameInput[],
  input: {
    preferences: UserPreferences;
    learned: LearnedPreferences;
    excludedGameIds: string[];
    sessionExcludedGameIds?: string[];
    strategy: RecommendationStrategy;
    now: Date;
  },
): GameInput[] {
  const excluded = new Set(input.excludedGameIds);
  for (const id of input.sessionExcludedGameIds ?? []) excluded.add(id);

  const backlogStrategies = new Set<RecommendationStrategy>([
    "BACKLOG",
    "REDISCOVERY",
  ]);

  return games.filter((game) => {
    if (excluded.has(game.id)) return false;
    if (game.status && HARD_STATUS.has(game.status)) return false;

    if (isHardExcludedByLearned(input.learned, game.id)) return false;
    if (isTemporarilyExcluded(input.learned, game.id, input.now)) return false;

    const { multiplayer } = input.preferences;
    if (multiplayer === "single" && game.isMultiplayer === true) return false;
    if (multiplayer === "multi" && game.isMultiplayer === false) return false;

    if (backlogStrategies.has(input.strategy)) {
      const classified = classifyGame(
        {
          id: game.id,
          name: game.name,
          genres: game.genres,
          tags: game.tags,
          rating: game.rating,
          playtimeMinutes: game.playtimeMinutes,
          lastPlayedAt: game.lastPlayedAt,
          addedAt: game.addedAt ?? null,
          releaseDate: game.releaseDate ?? null,
          isMultiplayer: game.isMultiplayer,
          estimatedSessionMinutes: game.estimatedSessionMinutes,
          coverUrl: game.coverUrl,
          steamAppId: game.steamAppId,
          status: game.status ?? "UNPLAYED",
        },
        { now: input.now },
      );
      if (!classified.inBacklog) return false;
    }

    return true;
  });
}
