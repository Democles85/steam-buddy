import { requireEnv } from "@/lib/env";

const STEAM_OPENID = "https://steamcommunity.com/openid/login";
const STEAM_ID_REGEX = /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/;

export type SteamProfile = {
  personaName: string | null;
  avatarUrl: string | null;
};

export function buildSteamLoginUrl(returnTo: string): string {
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": new URL(returnTo).origin,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  return `${STEAM_OPENID}?${params.toString()}`;
}

export async function verifySteamOpenId(
  searchParams: URLSearchParams,
): Promise<string> {
  const mode = searchParams.get("openid.mode");
  if (mode !== "id_res") {
    throw new Error("Invalid Steam OpenID response");
  }

  const claimedId = searchParams.get("openid.claimed_id");
  if (!claimedId) {
    throw new Error("Missing Steam claimed identity");
  }

  const match = claimedId.match(STEAM_ID_REGEX);
  if (!match?.[1]) {
    throw new Error("Unable to parse Steam ID");
  }

  const verification = new URLSearchParams(searchParams);
  verification.set("openid.mode", "check_authentication");

  const response = await fetch(STEAM_OPENID, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: verification.toString(),
  });

  if (!response.ok) {
    throw new Error("Steam OpenID verification request failed");
  }

  const body = await response.text();
  if (!body.includes("is_valid:true")) {
    throw new Error("Steam OpenID assertion is invalid");
  }

  return match[1];
}

export async function fetchSteamProfile(steamId: string): Promise<SteamProfile> {
  const apiKey = requireEnv("STEAM_API_KEY");
  const url = new URL(
    "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/",
  );
  url.searchParams.set("key", apiKey);
  url.searchParams.set("steamids", steamId);

  const response = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!response.ok) {
    return { personaName: null, avatarUrl: null };
  }

  const data = (await response.json()) as {
    response?: {
      players?: Array<{
        personaname?: string;
        avatar?: string;
        avatarmedium?: string;
        avatarfull?: string;
      }>;
    };
  };

  const player = data.response?.players?.[0];
  return {
    personaName: player?.personaname ?? null,
    avatarUrl:
      player?.avatarmedium ?? player?.avatarfull ?? player?.avatar ?? null,
  };
}

/** @deprecated Use fetchSteamProfile */
export async function fetchSteamPersonaName(steamId: string): Promise<string | null> {
  const profile = await fetchSteamProfile(steamId);
  return profile.personaName;
}
