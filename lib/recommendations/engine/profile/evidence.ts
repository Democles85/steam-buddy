import { GENRE_ALIASES } from "../config";
import { profileConfig } from "../config";
import type { PreferenceEvidence } from "../types";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";
import type { RecommendationFeedbackType } from "@/lib/recommendations/feedback/types";
import { resolvePreferenceGenreKeys } from "@/lib/recommendations/feedback/genres";

function expandGenreKey(key: string): string[] {
  const lower = key.toLowerCase();
  return [lower, ...(GENRE_ALIASES[lower] ?? [])];
}

export function evidenceFromExplicitPreferences(
  preferences: UserPreferences,
  now: Date = new Date(),
): PreferenceEvidence[] {
  const out: PreferenceEvidence[] = [];

  for (const genre of preferences.genres) {
    for (const key of expandGenreKey(genre)) {
      out.push({
        dimension: "genre",
        key,
        signal: 0.85,
        confidence: 0.9,
        source: "EXPLICIT_PREFERENCE",
        timestamp: now,
      });
    }
  }

  if (preferences.mood === "challenging") {
    out.push({
      dimension: "difficulty",
      key: "difficulty",
      signal: 0.7,
      confidence: 0.75,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  } else if (preferences.mood === "relaxing") {
    out.push({
      dimension: "difficulty",
      key: "difficulty",
      signal: -0.55,
      confidence: 0.7,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  }

  if (preferences.sessionLength === "under_30" || preferences.sessionLength === "30_60") {
    out.push({
      dimension: "gameLength",
      key: "gameLength",
      signal: -0.5,
      confidence: 0.7,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  } else if (preferences.sessionLength === "over_120") {
    out.push({
      dimension: "gameLength",
      key: "gameLength",
      signal: 0.6,
      confidence: 0.7,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  }

  if (preferences.multiplayer === "single") {
    out.push({
      dimension: "multiplayer",
      key: "multiplayer",
      signal: -0.8,
      confidence: 0.85,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  } else if (preferences.multiplayer === "multi") {
    out.push({
      dimension: "multiplayer",
      key: "multiplayer",
      signal: 0.8,
      confidence: 0.85,
      source: "EXPLICIT_PREFERENCE",
      timestamp: now,
    });
  }

  return out;
}

export function evidenceFromLibraryGames(
  games: GameInput[],
  now: Date = new Date(),
): PreferenceEvidence[] {
  const out: PreferenceEvidence[] = [];

  for (const game of games) {
    const play = game.playtimeMinutes;
    const status = game.status ?? "UNPLAYED";

    const genreKeys = resolvePreferenceGenreKeys(game.genres);

    if (play <= 0 && status === "UNPLAYED") {
      for (const key of genreKeys.slice(0, 3)) {
        out.push({
          dimension: "genre",
          key,
          signal: 0.05,
          confidence: 0.15,
          source: "OWNERSHIP",
          timestamp: now,
        });
      }
      continue;
    }

    const playSignal = Math.min(
      1,
      Math.sqrt(play / profileConfig.highPlaytimeMinutes),
    );
    const source =
      status === "COMPLETED"
        ? ("COMPLETION" as const)
        : play >= profileConfig.meaningfulPlayMinutes
          ? ("PLAYTIME" as const)
          : ("PLAY_HISTORY" as const);

    // Completions count even with sparse Steam playtime (manual mark-complete).
    const strength =
      status === "COMPLETED" ? Math.max(0.6, playSignal) : playSignal;

    for (const key of genreKeys) {
      out.push({
        dimension: "genre",
        key,
        signal: strength,
        confidence: Math.min(0.85, 0.3 + strength * 0.7),
        source,
        timestamp: game.lastPlayedAt ?? now,
      });
    }

    for (const tag of game.tags.slice(0, 8)) {
      out.push({
        dimension: "tag",
        key: tag.toLowerCase(),
        signal: strength * 0.85,
        confidence: Math.min(0.75, 0.2 + strength * 0.8),
        source,
        timestamp: game.lastPlayedAt ?? now,
      });
    }

    if (game.estimatedSessionMinutes != null) {
      const lengthSignal =
        game.estimatedSessionMinutes >= 120
          ? 0.45
          : game.estimatedSessionMinutes <= 45
            ? -0.35
            : 0;
      if (lengthSignal !== 0 && play >= profileConfig.meaningfulPlayMinutes) {
        out.push({
          dimension: "gameLength",
          key: "gameLength",
          signal: lengthSignal,
          confidence: 0.4,
          source: "PLAYTIME",
          timestamp: now,
        });
      }
    }

    if (game.isMultiplayer != null && play >= profileConfig.meaningfulPlayMinutes) {
      out.push({
        dimension: "multiplayer",
        key: "multiplayer",
        signal: game.isMultiplayer ? 0.4 : -0.4,
        confidence: 0.45,
        source: "PLAYTIME",
        timestamp: now,
      });
    }
  }

  return out;
}

export function evidenceFromFeedback(
  feedbackType: RecommendationFeedbackType,
  game: Pick<GameInput, "id" | "genres" | "tags" | "estimatedSessionMinutes">,
  now: Date = new Date(),
): PreferenceEvidence[] {
  const out: PreferenceEvidence[] = [];
  const keys = resolvePreferenceGenreKeys([...game.genres, ...game.tags]);

  switch (feedbackType) {
    case "GENRE_DISLIKE": {
      if (keys[0]) {
        out.push({
          dimension: "genre",
          key: keys[0],
          signal: -0.55,
          confidence: 0.7,
          source: "RECOMMENDATION_FEEDBACK",
          timestamp: now,
        });
      }
      break;
    }
    case "TOO_DIFFICULT": {
      out.push({
        dimension: "difficulty",
        key: "difficulty",
        signal: -0.55,
        confidence: 0.65,
        source: "RECOMMENDATION_FEEDBACK",
        timestamp: now,
      });
      break;
    }
    case "TOO_LONG": {
      out.push({
        dimension: "gameLength",
        key: "gameLength",
        signal: -0.5,
        confidence: 0.65,
        source: "RECOMMENDATION_FEEDBACK",
        timestamp: now,
      });
      break;
    }
    case "LIKED":
    case "SAVED":
    case "PLAYED": {
      for (const key of keys.slice(0, 2)) {
        out.push({
          dimension: "genre",
          key,
          signal: 0.35,
          confidence: 0.55,
          source: "RECOMMENDATION_ACCEPTANCE",
          timestamp: now,
        });
      }
      break;
    }
    case "COMPLETED": {
      // Durable completion affinity comes from library status evidence so
      // undo (Still playing) clears meters without leftover profile residue.
      break;
    }
    default:
      break;
  }

  return out;
}

/** Positive affinity from saved / played recommendation acceptances. */
export function evidenceFromAcceptedGames(
  games: GameInput[],
  now: Date = new Date(),
): PreferenceEvidence[] {
  const out: PreferenceEvidence[] = [];
  for (const game of games) {
    const keys = resolvePreferenceGenreKeys([...game.genres, ...game.tags]);
    for (const key of keys.slice(0, 2)) {
      out.push({
        dimension: "genre",
        key,
        signal: 0.4,
        confidence: 0.55,
        source: "RECOMMENDATION_ACCEPTANCE",
        timestamp: now,
      });
    }
  }
  return out;
}
