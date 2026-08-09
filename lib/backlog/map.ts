import type { GameInput } from "@/lib/recommendations/types";

import type { BacklogGameInput } from "./types";

export function toBacklogGameInput(game: GameInput): BacklogGameInput {
  return {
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
  };
}
