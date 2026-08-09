import type { GameMetadata, IgdbGameRaw } from "./types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeCoverUrl(url: string | undefined): string | null {
  if (!url) return null;
  const absolute = url.startsWith("//") ? `https:${url}` : url;
  // Store a high-res IGDB size; the UI can still downscale for thumbs.
  return absolute.replace(/\/t_[^/]+\//, "/t_cover_big_2x/");
}

const MULTIPLAYER_MODE_SLUGS = new Set([
  "multiplayer",
  "co-operative",
  "massively-multiplayer-online-mmo",
  "split-screen",
]);

export function transformIgdbGame(raw: IgdbGameRaw): GameMetadata {
  const genres = (raw.genres ?? []).map((genre) => ({
    slug: genre.slug ?? slugify(genre.name),
    name: genre.name,
  }));

  const tags = [
    ...(raw.themes ?? []),
    ...(raw.keywords ?? []).slice(0, 12),
  ].map((tag) => ({
    slug: tag.slug ?? slugify(tag.name),
    name: tag.name,
  }));

  const modes = raw.game_modes ?? [];
  const isMultiplayer = modes.length
    ? modes.some((mode) =>
        MULTIPLAYER_MODE_SLUGS.has(mode.slug ?? slugify(mode.name)),
      )
    : null;

  // Heuristic session length from genres/tags when IGDB has no duration field.
  const genreSlugs = new Set(genres.map((g) => g.slug));
  let estimatedSessionMinutes: number | null = 60;
  if (genreSlugs.has("role-playing-rpg") || genreSlugs.has("adventure")) {
    estimatedSessionMinutes = 120;
  } else if (genreSlugs.has("strategy") || genreSlugs.has("simulator")) {
    estimatedSessionMinutes = 90;
  } else if (genreSlugs.has("racing") || genreSlugs.has("sport") || genreSlugs.has("arcade")) {
    estimatedSessionMinutes = 30;
  } else if (genreSlugs.has("indie") || genreSlugs.has("puzzle")) {
    estimatedSessionMinutes = 45;
  }

  return {
    igdbId: raw.id,
    name: raw.name ?? "Unknown",
    description: raw.summary ?? null,
    coverUrl: normalizeCoverUrl(raw.cover?.url),
    releaseDate: raw.first_release_date
      ? new Date(raw.first_release_date * 1000)
      : null,
    rating: typeof raw.rating === "number" ? Number(raw.rating.toFixed(2)) : null,
    genres,
    tags,
    isMultiplayer,
    estimatedSessionMinutes,
  };
}
