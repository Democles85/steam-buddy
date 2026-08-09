"use server";

import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";

import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import {
  calculateGamingPersonality,
  getArchetypeById,
  toPublicCard,
  type GamingArchetypeId,
  type GamingPersonality,
  type PersonalityInput,
  type PublicPersonalityCard,
} from "@/lib/personality";
import {
  loadLearnedPreferencesForUser,
  loadLibraryGamesForUser,
  loadUserPreferencesForUser,
} from "@/lib/actions/recommendations-data";

function createShareId(): string {
  return randomBytes(16).toString("hex");
}

async function loadPersonalityInput(userId: string): Promise<{
  input: PersonalityInput;
  previousPrimaryId: GamingArchetypeId | null;
}> {
  const db = getDb();
  const [games, preferences, learned, feedback, history, profile] =
    await Promise.all([
      loadLibraryGamesForUser(userId),
      loadUserPreferencesForUser(userId),
      loadLearnedPreferencesForUser(userId),
      db
        .select({
          feedbackType: schema.recommendationFeedback.feedbackType,
          gameId: schema.recommendationFeedback.gameId,
        })
        .from(schema.recommendationFeedback)
        .where(eq(schema.recommendationFeedback.userId, userId)),
      db
        .select({
          gameId: schema.recommendationHistory.gameId,
          action: schema.recommendationHistory.action,
        })
        .from(schema.recommendationHistory)
        .where(eq(schema.recommendationHistory.userId, userId))
        .limit(300),
      db
        .select({
          previousPrimaryArchetype:
            schema.userPersonalityProfiles.previousPrimaryArchetype,
          lastPrimaryArchetype:
            schema.userPersonalityProfiles.lastPrimaryArchetype,
        })
        .from(schema.userPersonalityProfiles)
        .where(eq(schema.userPersonalityProfiles.userId, userId))
        .limit(1),
    ]);

  const previous = (profile[0]?.previousPrimaryArchetype ??
    null) as GamingArchetypeId | null;

  return {
    previousPrimaryId: previous,
    input: {
      games: games.map((game) => ({
        id: game.id,
        genres: game.genres,
        tags: game.tags,
        playtimeMinutes: game.playtimeMinutes,
        status: game.status ?? "UNPLAYED",
        isMultiplayer: game.isMultiplayer,
        estimatedSessionMinutes: game.estimatedSessionMinutes,
      })),
      preferences: {
        mood: preferences.mood,
        sessionLength: preferences.sessionLength,
        multiplayer: preferences.multiplayer,
        genres: preferences.genres,
      },
      learnedGenreWeights: learned.genreWeights,
      feedback,
      history,
      previousPrimaryId: previous,
    },
  };
}

async function persistPersonalitySnapshot(
  userId: string,
  personality: GamingPersonality,
): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({
      lastPrimaryArchetype: schema.userPersonalityProfiles.lastPrimaryArchetype,
      previousPrimaryArchetype:
        schema.userPersonalityProfiles.previousPrimaryArchetype,
      shareId: schema.userPersonalityProfiles.shareId,
      sharingEnabled: schema.userPersonalityProfiles.sharingEnabled,
    })
    .from(schema.userPersonalityProfiles)
    .where(eq(schema.userPersonalityProfiles.userId, userId))
    .limit(1);

  const last = existing[0]?.lastPrimaryArchetype ?? null;
  const nextPrimary = personality.primary.archetype.id;
  let previous = existing[0]?.previousPrimaryArchetype ?? null;
  if (last && last !== nextPrimary) {
    previous = last;
  }

  const card = toPublicCard(personality);
  const sharingEnabled = existing[0]?.sharingEnabled ?? false;

  await db
    .insert(schema.userPersonalityProfiles)
    .values({
      userId,
      previousPrimaryArchetype: previous,
      lastPrimaryArchetype: nextPrimary,
      shareId: existing[0]?.shareId ?? null,
      sharingEnabled,
      shareSnapshot: sharingEnabled ? card : null,
      calculatedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.userPersonalityProfiles.userId,
      set: {
        previousPrimaryArchetype: previous,
        lastPrimaryArchetype: nextPrimary,
        ...(sharingEnabled ? { shareSnapshot: card } : {}),
        calculatedAt: new Date(),
        updatedAt: new Date(),
      },
    });
}

export type PersonalityPageData = {
  personality: GamingPersonality;
  previousName: string | null;
  sharingEnabled: boolean;
  shareUrl: string | null;
};

export async function getGamingPersonalityAction(): Promise<PersonalityPageData | null> {
  try {
    const user = await requireUser();
    const { input, previousPrimaryId } = await loadPersonalityInput(user.id);
    const personality = calculateGamingPersonality({
      ...input,
      previousPrimaryId,
    });
    await persistPersonalitySnapshot(user.id, personality);

    const db = getDb();
    const rows = await db
      .select({
        sharingEnabled: schema.userPersonalityProfiles.sharingEnabled,
        shareId: schema.userPersonalityProfiles.shareId,
        previousPrimaryArchetype:
          schema.userPersonalityProfiles.previousPrimaryArchetype,
      })
      .from(schema.userPersonalityProfiles)
      .where(eq(schema.userPersonalityProfiles.userId, user.id))
      .limit(1);

    const previousId = rows[0]?.previousPrimaryArchetype;
    const previousName = previousId
      ? (getArchetypeById(previousId)?.name ?? null)
      : null;

    const shareId = rows[0]?.shareId;
    const sharingEnabled = Boolean(rows[0]?.sharingEnabled && shareId);

    return {
      personality: {
        ...personality,
        evolving: Boolean(
          previousId && previousId !== personality.primary.archetype.id,
        ),
        previousPrimaryId: (previousId as GamingArchetypeId | null) ?? null,
      },
      previousName,
      sharingEnabled,
      shareUrl: sharingEnabled && shareId ? `/personality/${shareId}` : null,
    };
  } catch {
    return null;
  }
}

export async function setPersonalitySharingAction(enabled: boolean): Promise<{
  ok: boolean;
  shareUrl?: string | null;
  message?: string;
}> {
  try {
    const user = await requireUser();
    const { input, previousPrimaryId } = await loadPersonalityInput(user.id);
    const personality = calculateGamingPersonality({
      ...input,
      previousPrimaryId,
    });
    const card = toPublicCard(personality);
    const db = getDb();

    const existing = await db
      .select({
        shareId: schema.userPersonalityProfiles.shareId,
      })
      .from(schema.userPersonalityProfiles)
      .where(eq(schema.userPersonalityProfiles.userId, user.id))
      .limit(1);

    const shareId =
      enabled
        ? (existing[0]?.shareId ?? createShareId())
        : (existing[0]?.shareId ?? null);

    await db
      .insert(schema.userPersonalityProfiles)
      .values({
        userId: user.id,
        shareId,
        sharingEnabled: enabled,
        shareSnapshot: enabled ? card : null,
        lastPrimaryArchetype: personality.primary.archetype.id,
        previousPrimaryArchetype: previousPrimaryId,
        calculatedAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.userPersonalityProfiles.userId,
        set: {
          shareId,
          sharingEnabled: enabled,
          shareSnapshot: enabled ? card : null,
          updatedAt: new Date(),
        },
      });

    return {
      ok: true,
      shareUrl: enabled && shareId ? `/personality/${shareId}` : null,
    };
  } catch {
    return { ok: false, message: "Could not update sharing settings." };
  }
}

export async function getPublicPersonalityAction(
  shareId: string,
): Promise<PublicPersonalityCard | null> {
  // Reject obviously invalid / sequential ids.
  if (!/^[a-f0-9]{32}$/i.test(shareId)) return null;

  try {
    const db = getDb();
    const rows = await db
      .select({
        sharingEnabled: schema.userPersonalityProfiles.sharingEnabled,
        shareSnapshot: schema.userPersonalityProfiles.shareSnapshot,
        shareId: schema.userPersonalityProfiles.shareId,
      })
      .from(schema.userPersonalityProfiles)
      .where(eq(schema.userPersonalityProfiles.shareId, shareId))
      .limit(1);

    const row = rows[0];
    if (!row?.sharingEnabled || !row.shareSnapshot) return null;
    return row.shareSnapshot;
  } catch {
    return null;
  }
}
