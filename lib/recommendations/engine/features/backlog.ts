import { classifyGame } from "@/lib/backlog/classify";
import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import { clamp01to100, daysBetween } from "./utils";

export function computeBacklogFit(
  game: GameInput,
  ctx: EngineContext,
): { score: number; backlogClass: FeatureSignalsClass } {
  const classified = classifyGame(
    {
      id: game.id,
      name: game.name,
      genres: game.genres,
      tags: game.tags,
      rating: game.rating,
      playtimeMinutes: game.playtimeMinutes,
      lastPlayedAt: game.lastPlayedAt,
      addedAt: game.addedAt ?? null,
      releaseDate: game.releaseDate ?? null,
      isMultiplayer: game.isMultiplayer,
      estimatedSessionMinutes: game.estimatedSessionMinutes,
      coverUrl: game.coverUrl,
      steamAppId: game.steamAppId,
      status: game.status ?? "UNPLAYED",
    },
    { now: ctx.now },
  );

  const backlogClass = classified.classification as FeatureSignalsClass;

  if (
    classified.classification === "COMPLETED" ||
    classified.classification === "NOT_INTERESTED"
  ) {
    return { score: 0, backlogClass };
  }

  let score = 40;

  switch (classified.classification) {
    case "UNPLAYED":
      score = 78;
      break;
    case "ABANDONED":
      score = ctx.strategy === "REDISCOVERY" ? 88 : 70;
      break;
    case "STARTED":
      score = ctx.strategy === "REDISCOVERY" ? 82 : 65;
      break;
    case "PLAYING":
      score = 55;
      break;
  }

  if (game.lastPlayedAt) {
    const days = daysBetween(ctx.now, game.lastPlayedAt);
    if (days > 180) score += 10;
    else if (days > 90) score += 6;
    else if (days < 7) score -= 15;
  }

  if (ctx.strategy === "BACKLOG" && classified.inBacklog) {
    score += 8;
  }

  if (ctx.strategy === "DISCOVERY") {
    score *= 0.65;
  }

  return { score: clamp01to100(score), backlogClass };
}

type FeatureSignalsClass =
  | "UNPLAYED"
  | "STARTED"
  | "PLAYING"
  | "ABANDONED"
  | "COMPLETED"
  | "NOT_INTERESTED"
  | "UNKNOWN";
