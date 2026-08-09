import { z } from "zod";

import type { BacklogClass, ClassifiedBacklogGame } from "./types";

export const backlogFilterSchema = z.object({
  status: z
    .enum([
      "UNPLAYED",
      "STARTED",
      "PLAYING",
      "ABANDONED",
      "COMPLETED",
      "NOT_INTERESTED",
      "BACKLOG",
    ])
    .optional(),
  genre: z.string().min(1).max(64).optional(),
  maxPlaytimeHours: z.coerce.number().min(0).max(10_000).optional(),
  minPlaytimeHours: z.coerce.number().min(0).max(10_000).optional(),
  minRating: z.coerce.number().min(0).max(100).optional(),
  releaseYearMin: z.coerce.number().int().min(1970).max(2100).optional(),
  releaseYearMax: z.coerce.number().int().min(1970).max(2100).optional(),
  unplayedThresholdMinutes: z.coerce.number().int().min(0).max(600).optional(),
  abandonedAfterDays: z.coerce.number().int().min(1).max(3650).optional(),
});

export type BacklogFilters = z.infer<typeof backlogFilterSchema>;

export const backlogSettingsSchema = z.object({
  unplayedThresholdMinutes: z.coerce.number().int().min(0).max(600).optional(),
  abandonedAfterDays: z.coerce.number().int().min(1).max(3650).optional(),
});

export function applyBacklogFilters(
  games: ClassifiedBacklogGame[],
  filters: BacklogFilters,
): ClassifiedBacklogGame[] {
  return games.filter((game) => {
    if (filters.status === "BACKLOG") {
      if (!game.inBacklog) return false;
    } else if (filters.status) {
      if (game.classification !== (filters.status as BacklogClass)) {
        return false;
      }
    }

    if (filters.genre) {
      const needle = filters.genre.toLowerCase();
      const hit = game.genres.some(
        (g) => g.toLowerCase() === needle || g.toLowerCase().includes(needle),
      );
      if (!hit) return false;
    }

    if (filters.maxPlaytimeHours != null) {
      if (game.playtimeMinutes > filters.maxPlaytimeHours * 60) return false;
    }
    if (filters.minPlaytimeHours != null) {
      if (game.playtimeMinutes < filters.minPlaytimeHours * 60) return false;
    }

    if (filters.minRating != null) {
      if (game.rating == null || game.rating < filters.minRating) return false;
    }

    if (filters.releaseYearMin != null || filters.releaseYearMax != null) {
      if (!game.releaseDate) return false;
      const year = game.releaseDate.getUTCFullYear();
      if (filters.releaseYearMin != null && year < filters.releaseYearMin) {
        return false;
      }
      if (filters.releaseYearMax != null && year > filters.releaseYearMax) {
        return false;
      }
    }

    return true;
  });
}
