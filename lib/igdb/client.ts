import { requireEnv } from "@/lib/env";

import { transformIgdbGame } from "./transform";
import type { GameMetadata, IgdbGameRaw } from "./types";

type TwitchToken = {
  access_token: string;
  expires_at: number;
};

let cachedToken: TwitchToken | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expires_at > Date.now() + 60_000) {
    return cachedToken.access_token;
  }

  const clientId = requireEnv("IGDB_CLIENT_ID");
  const clientSecret = requireEnv("IGDB_CLIENT_SECRET");

  const response = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to authenticate with IGDB/Twitch");
  }

  const data = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };

  cachedToken = {
    access_token: data.access_token,
    expires_at: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.access_token;
}

async function igdbQuery(body: string): Promise<IgdbGameRaw[]> {
  const token = await getAccessToken();
  const clientId = requireEnv("IGDB_CLIENT_ID");

  const response = await fetch("https://api.igdb.com/v4/games", {
    method: "POST",
    headers: {
      "Client-ID": clientId,
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "text/plain",
    },
    body,
  });

  if (response.status === 429) {
    throw new Error("IGDB rate limited");
  }

  if (!response.ok) {
    throw new Error("IGDB request failed");
  }

  return (await response.json()) as IgdbGameRaw[];
}

export async function fetchMetadataBySteamAppId(
  steamAppId: number,
  nameHint?: string,
): Promise<GameMetadata | null> {
  try {
    const byExternal = await igdbQuery(`
      fields name,summary,first_release_date,rating,cover.url,genres.name,genres.slug,themes.name,themes.slug,keywords.name,keywords.slug,game_modes.name,game_modes.slug,external_games.uid,external_games.category;
      where external_games.uid = "${steamAppId}" & external_games.category = 1;
      limit 1;
    `);

    if (byExternal[0]) {
      return transformIgdbGame(byExternal[0]);
    }

    if (!nameHint) return null;

    const escaped = nameHint.replace(/"/g, "");
    const byName = await igdbQuery(`
      search "${escaped}";
      fields name,summary,first_release_date,rating,cover.url,genres.name,genres.slug,themes.name,themes.slug,keywords.name,keywords.slug,game_modes.name,game_modes.slug;
      limit 1;
    `);

    return byName[0] ? transformIgdbGame(byName[0]) : null;
  } catch {
    return null;
  }
}
