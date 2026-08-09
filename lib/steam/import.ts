import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb, schema } from "@/db";

import { fetchOwnedGames } from "./client";

export const IMPORT_TTL_MS = 6 * 60 * 60 * 1000;
const UPSERT_CHUNK_SIZE = 100;

export type ImportResult = {
  imported: number;
  skipped: boolean;
  lastImportedAt: Date | null;
};

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export async function getLastImportAt(userId: string): Promise<Date | null> {
  const db = getDb();
  const rows = await db
    .select({ lastImportedAt: schema.userGames.lastImportedAt })
    .from(schema.userGames)
    .where(eq(schema.userGames.userId, userId))
    .orderBy(desc(schema.userGames.lastImportedAt))
    .limit(1);
  return rows[0]?.lastImportedAt ?? null;
}

export async function importSteamLibrary(
  userId: string,
  steamId: string,
  options: { force?: boolean } = {},
): Promise<ImportResult> {
  const lastImportedAt = await getLastImportAt(userId);
  if (
    !options.force &&
    lastImportedAt &&
    Date.now() - lastImportedAt.getTime() < IMPORT_TTL_MS
  ) {
    return { imported: 0, skipped: true, lastImportedAt };
  }

  const owned = await fetchOwnedGames(steamId);
  const db = getDb();
  const now = new Date();
  const appIdToGameId = new Map<number, string>();

  for (const chunk of chunkArray(owned, UPSERT_CHUNK_SIZE)) {
    const upserted = await db
      .insert(schema.games)
      .values(
        chunk.map((game) => ({
          steamAppId: game.appId,
          name: game.name,
          updatedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: schema.games.steamAppId,
        set: {
          name: sql`excluded.name`,
          updatedAt: now,
        },
      })
      .returning({
        id: schema.games.id,
        steamAppId: schema.games.steamAppId,
      });

    for (const row of upserted) {
      appIdToGameId.set(row.steamAppId, row.id);
    }
  }

  const missingAppIds = owned
    .map((game) => game.appId)
    .filter((appId) => !appIdToGameId.has(appId));

  for (const chunk of chunkArray(missingAppIds, UPSERT_CHUNK_SIZE)) {
    if (chunk.length === 0) continue;
    const rows = await db
      .select({
        id: schema.games.id,
        steamAppId: schema.games.steamAppId,
      })
      .from(schema.games)
      .where(inArray(schema.games.steamAppId, chunk));

    for (const row of rows) {
      appIdToGameId.set(row.steamAppId, row.id);
    }
  }

  for (const chunk of chunkArray(owned, UPSERT_CHUNK_SIZE)) {
    const values = chunk
      .map((game) => {
        const gameId = appIdToGameId.get(game.appId);
        if (!gameId) return null;
        return {
          userId,
          gameId,
          playtimeMinutes: game.playtimeMinutes,
          lastPlayedAt: game.lastPlayedAt,
          lastImportedAt: now,
          updatedAt: now,
        };
      })
      .filter((value): value is NonNullable<typeof value> => Boolean(value));

    if (values.length === 0) continue;

    await db
      .insert(schema.userGames)
      .values(values)
      .onConflictDoUpdate({
        target: [schema.userGames.userId, schema.userGames.gameId],
        set: {
          playtimeMinutes: sql`excluded.playtime_minutes`,
          lastPlayedAt: sql`excluded.last_played_at`,
          lastImportedAt: now,
          updatedAt: now,
        },
      });
  }

  return {
    imported: owned.length,
    skipped: false,
    lastImportedAt: now,
  };
}

export async function getLibraryCount(userId: string): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.userGames)
    .where(eq(schema.userGames.userId, userId));
  return rows[0]?.count ?? 0;
}

export async function userOwnsGame(
  userId: string,
  gameId: string,
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .select({ id: schema.userGames.id })
    .from(schema.userGames)
    .where(
      and(eq(schema.userGames.userId, userId), eq(schema.userGames.gameId, gameId)),
    )
    .limit(1);
  return Boolean(rows[0]);
}
