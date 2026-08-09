import { createHash, randomBytes } from "node:crypto";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getDb, schema } from "@/db";
import { requireEnv } from "@/lib/env";

import { SESSION_COOKIE, SESSION_TTL_DAYS } from "./constants";
import { fetchSteamProfile } from "./steam-openid";

export type SessionUser = {
  id: string;
  steamId: string;
  personaName: string | null;
  avatarUrl: string | null;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function sessionExpiry(): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + SESSION_TTL_DAYS);
  return expires;
}

export async function createSession(userId: string): Promise<string> {
  // Ensure AUTH_SECRET exists so misconfigured deploys fail early.
  requireEnv("AUTH_SECRET");

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const db = getDb();

  await db.insert(schema.sessions).values({
    userId,
    tokenHash,
    expiresAt: sessionExpiry(),
  });

  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  const db = getDb();
  await db
    .delete(schema.sessions)
    .where(eq(schema.sessions.tokenHash, hashToken(token)));
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const db = getDb();
    const tokenHash = hashToken(token);
    const rows = await db
      .select({
        id: schema.users.id,
        steamId: schema.users.steamId,
        personaName: schema.users.personaName,
        avatarUrl: schema.users.avatarUrl,
        expiresAt: schema.sessions.expiresAt,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
      .where(eq(schema.sessions.tokenHash, tokenHash))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    if (row.expiresAt.getTime() < Date.now()) {
      await destroySession(token);
      return null;
    }

    let personaName = row.personaName;
    let avatarUrl = row.avatarUrl;

    // Backfill Steam avatar for users who signed in before avatar support.
    if (!avatarUrl) {
      try {
        const profile = await fetchSteamProfile(row.steamId);
        personaName = profile.personaName ?? personaName;
        avatarUrl = profile.avatarUrl;
        if (profile.avatarUrl || profile.personaName) {
          await db
            .update(schema.users)
            .set({
              personaName,
              avatarUrl,
              updatedAt: new Date(),
            })
            .where(eq(schema.users.id, row.id));
        }
      } catch {
        // Keep session usable even if Steam profile lookup fails.
      }
    }

    return {
      id: row.id,
      steamId: row.steamId,
      personaName,
      avatarUrl,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: sessionExpiry(),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
