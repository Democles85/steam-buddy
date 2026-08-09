import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";

import { getDb, schema } from "@/db";

import { fetchMetadataBySteamAppId } from "./client";

export const METADATA_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ENRICH_CONCURRENCY = 5;

async function upsertTaxonomy(
  table: typeof schema.genres | typeof schema.tags,
  items: Array<{ slug: string; name: string }>,
): Promise<Map<string, string>> {
  const db = getDb();
  const map = new Map<string, string>();
  if (items.length === 0) return map;

  const unique = [...new Map(items.map((item) => [item.slug, item])).values()];
  const rows = await db
    .insert(table)
    .values(unique)
    .onConflictDoUpdate({
      target: table.slug,
      set: { name: sql`excluded.name` },
    })
    .returning({ id: table.id, slug: table.slug });

  for (const row of rows) {
    map.set(row.slug, row.id);
  }
  return map;
}

export async function enrichGameMetadata(gameId: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.games)
    .where(eq(schema.games.id, gameId))
    .limit(1);
  const game = rows[0];
  if (!game) return false;

  if (
    game.metadataFetchedAt &&
    Date.now() - game.metadataFetchedAt.getTime() < METADATA_TTL_MS
  ) {
    return false;
  }

  const metadata = await fetchMetadataBySteamAppId(game.steamAppId, game.name);
  const now = new Date();

  if (!metadata) {
    await db
      .update(schema.games)
      .set({ metadataFetchedAt: now, updatedAt: now })
      .where(eq(schema.games.id, gameId));
    return false;
  }

  await db
    .update(schema.games)
    .set({
      igdbId: metadata.igdbId,
      coverUrl: metadata.coverUrl,
      description: metadata.description,
      releaseDate: metadata.releaseDate,
      rating: metadata.rating?.toFixed(2) ?? null,
      isMultiplayer: metadata.isMultiplayer,
      estimatedSessionMinutes: metadata.estimatedSessionMinutes,
      metadataFetchedAt: now,
      updatedAt: now,
    })
    .where(eq(schema.games.id, gameId));

  const genreMap = await upsertTaxonomy(schema.genres, metadata.genres);
  const tagMap = await upsertTaxonomy(schema.tags, metadata.tags);

  await db.delete(schema.gameGenres).where(eq(schema.gameGenres.gameId, gameId));
  await db.delete(schema.gameTags).where(eq(schema.gameTags.gameId, gameId));

  const genreRows = [...genreMap.values()].map((genreId) => ({
    gameId,
    genreId,
  }));
  const tagRows = [...tagMap.values()].map((tagId) => ({ gameId, tagId }));

  if (genreRows.length) {
    await db.insert(schema.gameGenres).values(genreRows);
  }
  if (tagRows.length) {
    await db.insert(schema.gameTags).values(tagRows);
  }

  return true;
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;

  async function run(): Promise<void> {
    while (index < items.length) {
      const current = index;
      index += 1;
      const item = items[current];
      if (item !== undefined) {
        await worker(item);
      }
    }
  }

  const size = Math.min(concurrency, Math.max(items.length, 1));
  await Promise.all(Array.from({ length: size }, () => run()));
}

export async function enrichLibraryMetadata(
  userId: string,
  limit = 40,
): Promise<number> {
  const db = getDb();
  const staleBefore = new Date(Date.now() - METADATA_TTL_MS);

  const candidates = await db
    .select({ id: schema.games.id })
    .from(schema.userGames)
    .innerJoin(schema.games, eq(schema.userGames.gameId, schema.games.id))
    .where(
      and(
        eq(schema.userGames.userId, userId),
        or(
          isNull(schema.games.metadataFetchedAt),
          lt(schema.games.metadataFetchedAt, staleBefore),
        ),
      ),
    )
    .limit(limit);

  let enriched = 0;
  await runPool(candidates, ENRICH_CONCURRENCY, async (candidate) => {
    const did = await enrichGameMetadata(candidate.id);
    if (did) enriched += 1;
  });
  return enriched;
}

export async function loadGenreNamesForGames(
  gameIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (gameIds.length === 0) return map;

  const db = getDb();
  const rows = await db
    .select({
      gameId: schema.gameGenres.gameId,
      name: schema.genres.name,
      slug: schema.genres.slug,
    })
    .from(schema.gameGenres)
    .innerJoin(schema.genres, eq(schema.gameGenres.genreId, schema.genres.id))
    .where(inArray(schema.gameGenres.gameId, gameIds));

  for (const row of rows) {
    const list = map.get(row.gameId) ?? [];
    list.push(row.slug);
    map.set(row.gameId, list);
  }
  return map;
}
