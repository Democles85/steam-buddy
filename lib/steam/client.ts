import { requireEnv } from "@/lib/env";

import { SteamApiError } from "./errors";
import type { SteamOwnedGame, SteamOwnedGamesResponse } from "./types";

export async function fetchOwnedGames(steamId: string): Promise<SteamOwnedGame[]> {
  let apiKey: string;
  try {
    apiKey = requireEnv("STEAM_API_KEY");
  } catch {
    throw new SteamApiError("Steam API key missing", "MISSING_KEY");
  }

  const url = new URL(
    "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/",
  );
  url.searchParams.set("key", apiKey);
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("include_appinfo", "1");
  url.searchParams.set("include_played_free_games", "1");
  url.searchParams.set("format", "json");

  const response = await fetch(url.toString(), { cache: "no-store" });

  if (response.status === 429) {
    throw new SteamApiError("Steam rate limited", "RATE_LIMITED");
  }

  if (response.status === 401 || response.status === 403) {
    throw new SteamApiError("Steam library private or unauthorized", "PRIVATE_LIBRARY");
  }

  if (!response.ok) {
    throw new SteamApiError("Steam API failure", "API_FAILURE");
  }

  const data = (await response.json()) as SteamOwnedGamesResponse;
  const games = data.response?.games;

  // Private profiles often return an empty response object without games.
  if (!games) {
    throw new SteamApiError("Steam library private or unavailable", "PRIVATE_LIBRARY");
  }

  if (games.length === 0) {
    throw new SteamApiError("Empty Steam library", "EMPTY_LIBRARY");
  }

  return games.map((game) => ({
    appId: game.appid,
    name: game.name?.trim() || `Steam App ${game.appid}`,
    playtimeMinutes: game.playtime_forever ?? 0,
    lastPlayedAt: game.rtime_last_played
      ? new Date(game.rtime_last_played * 1000)
      : null,
  }));
}
