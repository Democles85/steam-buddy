import { eq } from "drizzle-orm";

import { getDb, schema } from "@/db";
import { getEnv } from "@/lib/env";

import {
  clearSessionCookie,
  createSession,
  destroySession,
  getSessionUser,
  requireUser,
  setSessionCookie,
} from "./session";
import {
  buildSteamLoginUrl,
  fetchSteamProfile,
  verifySteamOpenId,
} from "./steam-openid";
import { SESSION_COOKIE } from "./constants";

export {
  getSessionUser,
  requireUser,
  SESSION_COOKIE,
  buildSteamLoginUrl,
};

/** Full Steam OpenID URL for browser redirects (never fetch via Next.js Link/RSC). */
export function getSteamLoginRedirectUrl(): string {
  const { APP_URL } = getEnv();
  return buildSteamLoginUrl(`${APP_URL}/api/auth/callback`);
}

export async function completeSteamLogin(
  searchParams: URLSearchParams,
): Promise<void> {
  const steamId = await verifySteamOpenId(searchParams);
  const profile = await fetchSteamProfile(steamId).catch(() => ({
    personaName: null,
    avatarUrl: null,
  }));
  const db = getDb();

  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.steamId, steamId))
    .limit(1);

  let userId = existing[0]?.id;
  if (userId) {
    await db
      .update(schema.users)
      .set({
        personaName: profile.personaName ?? existing[0]?.personaName ?? null,
        avatarUrl: profile.avatarUrl ?? existing[0]?.avatarUrl ?? null,
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, userId));
  } else {
    const inserted = await db
      .insert(schema.users)
      .values({
        steamId,
        personaName: profile.personaName,
        avatarUrl: profile.avatarUrl,
      })
      .returning({ id: schema.users.id });
    userId = inserted[0]!.id;
  }

  const token = await createSession(userId);
  await setSessionCookie(token);
}

export async function signOut(): Promise<void> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  await destroySession(token);
  await clearSessionCookie();
}
