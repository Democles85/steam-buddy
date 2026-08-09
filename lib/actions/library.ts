"use server";

import { and, asc, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import { after } from "next/server";

import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { enrichLibraryMetadata } from "@/lib/igdb/cache";
import {
  getLastImportAt,
  getLibraryCount,
  importSteamLibrary,
} from "@/lib/steam/import";
import { toUserFacingSteamError } from "@/lib/steam/errors";

export type LibraryGame = {
  id: string;
  gameId: string;
  name: string;
  steamAppId: number;
  playtimeMinutes: number;
  coverUrl: string | null;
  rating: number | null;
  genres: string[];
  lastPlayedAt: Date | null;
  status: "UNPLAYED" | "PLAYING" | "COMPLETED" | "ABANDONED" | "NOT_INTERESTED";
};

export async function importLibraryAction(force = false): Promise<{
  ok: boolean;
  message: string;
  imported?: number;
  skipped?: boolean;
}> {
  try {
    const user = await requireUser();
    const result = await importSteamLibrary(user.id, user.steamId, { force });
    if (result.skipped) {
      return {
        ok: true,
        skipped: true,
        imported: 0,
        message: "Library is already up to date. Force refresh to sync again.",
      };
    }

    // Steam sync should feel instant; IGDB enrichment continues after response.
    after(async () => {
      await enrichLibraryMetadata(user.id).catch(() => 0);
    });

    return {
      ok: true,
      skipped: false,
      imported: result.imported,
      message: `Imported ${result.imported} games from Steam. Cover details may keep updating in the background.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { ok: false, message: "Please sign in with Steam first." };
    }
    return { ok: false, message: toUserFacingSteamError(error) };
  }
}

export async function getDashboardStatsAction(): Promise<{
  libraryCount: number;
  lastImportedAt: Date | null;
}> {
  const user = await requireUser();
  const [libraryCount, lastImportedAt] = await Promise.all([
    getLibraryCount(user.id),
    getLastImportAt(user.id),
  ]);
  return { libraryCount, lastImportedAt };
}

export async function getLibraryGamesAction(input: {
  search?: string;
  genre?: string;
  sort?: "name" | "playtime" | "recent";
  page?: number;
  pageSize?: number;
}): Promise<{ games: LibraryGame[]; total: number; page: number }> {
  const user = await requireUser();
  const db = getDb();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 24));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(schema.userGames.userId, user.id)];
  if (input.search?.trim()) {
    conditions.push(ilike(schema.games.name, `%${input.search.trim()}%`));
  }

  const orderBy =
    input.sort === "playtime"
      ? desc(schema.userGames.playtimeMinutes)
      : input.sort === "recent"
        ? desc(schema.userGames.lastPlayedAt)
        : asc(schema.games.name);

  const baseQuery = db
    .select({
      id: schema.userGames.id,
      gameId: schema.games.id,
      name: schema.games.name,
      steamAppId: schema.games.steamAppId,
      playtimeMinutes: schema.userGames.playtimeMinutes,
      coverUrl: schema.games.coverUrl,
      rating: schema.games.rating,
      lastPlayedAt: schema.userGames.lastPlayedAt,
      status: schema.userGames.status,
    })
    .from(schema.userGames)
    .innerJoin(schema.games, eq(schema.userGames.gameId, schema.games.id))
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(pageSize)
    .offset(offset);

  const rows = await baseQuery;

  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.userGames)
    .innerJoin(schema.games, eq(schema.userGames.gameId, schema.games.id))
    .where(and(...conditions));

  const gameIds = rows.map((row) => row.gameId);
  const genreMap = new Map<string, string[]>();

  if (gameIds.length > 0) {
    const genreRows = await db
      .select({
        gameId: schema.gameGenres.gameId,
        name: schema.genres.name,
        slug: schema.genres.slug,
      })
      .from(schema.gameGenres)
      .innerJoin(schema.genres, eq(schema.gameGenres.genreId, schema.genres.id))
      .where(inArray(schema.gameGenres.gameId, gameIds));

    for (const genre of genreRows) {
      const list = genreMap.get(genre.gameId) ?? [];
      list.push(genre.name);
      genreMap.set(genre.gameId, list);
    }
  }

  let games: LibraryGame[] = rows.map((row) => ({
    ...row,
    rating: row.rating ? Number(row.rating) : null,
    genres: genreMap.get(row.gameId) ?? [],
  }));

  if (input.genre?.trim()) {
    const needle = input.genre.trim().toLowerCase();
    games = games.filter((game) =>
      game.genres.some((g) => g.toLowerCase().includes(needle)),
    );
  }

  return {
    games,
    total: countRows[0]?.count ?? 0,
    page,
  };
}
