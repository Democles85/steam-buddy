import type { UserGameStatus } from "@/lib/recommendations/types";

import type { BacklogGameInput } from "./types";

/** JSON-safe game payload for client-side backlog filtering. */
export type BacklogGameDto = {
  id: string;
  name: string;
  genres: string[];
  tags: string[];
  rating: number | null;
  playtimeMinutes: number;
  lastPlayedAt: string | null;
  addedAt: string | null;
  releaseDate: string | null;
  isMultiplayer: boolean | null;
  estimatedSessionMinutes: number | null;
  coverUrl: string | null;
  steamAppId: number;
  status: UserGameStatus;
};

export function toBacklogGameDto(game: BacklogGameInput): BacklogGameDto {
  return {
    id: game.id,
    name: game.name,
    genres: game.genres,
    tags: game.tags,
    rating: game.rating,
    playtimeMinutes: game.playtimeMinutes,
    lastPlayedAt: game.lastPlayedAt?.toISOString() ?? null,
    addedAt: game.addedAt?.toISOString() ?? null,
    releaseDate: game.releaseDate?.toISOString() ?? null,
    isMultiplayer: game.isMultiplayer,
    estimatedSessionMinutes: game.estimatedSessionMinutes,
    coverUrl: game.coverUrl,
    steamAppId: game.steamAppId,
    status: game.status,
  };
}

export function fromBacklogGameDto(game: BacklogGameDto): BacklogGameInput {
  return {
    id: game.id,
    name: game.name,
    genres: game.genres,
    tags: game.tags,
    rating: game.rating,
    playtimeMinutes: game.playtimeMinutes,
    lastPlayedAt: game.lastPlayedAt ? new Date(game.lastPlayedAt) : null,
    addedAt: game.addedAt ? new Date(game.addedAt) : null,
    releaseDate: game.releaseDate ? new Date(game.releaseDate) : null,
    isMultiplayer: game.isMultiplayer,
    estimatedSessionMinutes: game.estimatedSessionMinutes,
    coverUrl: game.coverUrl,
    steamAppId: game.steamAppId,
    status: game.status,
  };
}
