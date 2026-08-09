import { classifyGame } from "@/lib/backlog/classify";
import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";

import { selectCandidatePool } from "./candidates";
import { buildBehavioralCentroid } from "./centroid";
import { ENGINE_TOP_N, strategyWeights } from "./config";
import { formatDebugScore } from "./debug";
import { diversifyResults } from "./diversity";
import { buildEngineExplanation } from "./explain";
import { applyExploration } from "./exploration";
import { extractFeatures } from "./features/extract";
import { hardFilterCandidates } from "./filters";
import { buildPreferenceProfile } from "./profile/build-profile";
import { scoreFromFeatures } from "./score";
import { selectStrategy } from "./strategy/select";
import type {
  PipelineInput,
  PipelineLibraryStats,
  RecommendationResult,
} from "./types";

function computeLibraryStats(
  games: PipelineInput["games"],
  now: Date,
): PipelineLibraryStats {
  let backlogSize = 0;
  let completed = 0;
  let abandoned = 0;
  let unplayed = 0;

  for (const game of games) {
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
      { now },
    );
    if (classified.inBacklog) backlogSize += 1;
    if (classified.classification === "COMPLETED") completed += 1;
    if (classified.classification === "ABANDONED") abandoned += 1;
    if (classified.classification === "UNPLAYED") unplayed += 1;
  }

  return {
    totalLibrary: games.length,
    backlogSize,
    completed,
    abandoned,
    unplayed,
  };
}

export function runRecommendationPipeline(
  input: PipelineInput,
): RecommendationResult[] {
  const now = input.now ?? new Date();
  const limit = input.limit ?? ENGINE_TOP_N;
  const learned = input.learned ?? emptyLearnedPreferences();

  if (input.games.length === 0) return [];

  const libraryStats =
    input.libraryStats ?? computeLibraryStats(input.games, now);

  const profile = buildPreferenceProfile({
    preferences: input.preferences,
    games: input.games,
    learned,
    now,
  });

  const strategy = selectStrategy({
    preferences: input.preferences,
    libraryStats,
    forced: input.strategy,
  });

  const weights = strategyWeights[strategy];
  const centroid = buildBehavioralCentroid(input.games);

  const historyByGame = new Map<string, Date>();
  for (const event of input.history) {
    const prev = historyByGame.get(event.gameId);
    if (!prev || event.shownAt > prev) {
      historyByGame.set(event.gameId, event.shownAt);
    }
  }

  const filtered = hardFilterCandidates(input.games, {
    preferences: input.preferences,
    learned,
    excludedGameIds: input.excludedGameIds,
    sessionExcludedGameIds: input.sessionExcludedGameIds,
    strategy,
    now,
  });

  if (filtered.length === 0) return [];

  const pool = selectCandidatePool(filtered);

  const ctx = {
    preferences: input.preferences,
    learned,
    profile,
    strategy,
    weights,
    centroid,
    historyByGame,
    now,
    libraryStats,
  };

  const scored: RecommendationResult[] = pool.map((game) => {
    const extracted = extractFeatures(game, ctx);
    const breakdown = scoreFromFeatures({
      features: extracted.features,
      weights,
      signals: extracted.signals,
      extraPenalties:
        extracted.freshnessPenalty > 0.5
          ? { recentlyRecommended: -extracted.freshnessPenalty * 0.15 }
          : {},
    });

    const partial = {
      game,
      score: breakdown.finalScore,
      strategy,
      breakdown,
      explanation: {
        reasons: [],
        summary: "",
        confidence: 0,
      },
      exploration: false,
      confidence: 0,
    };

    const explanation = buildEngineExplanation(partial, profile);
    return {
      ...partial,
      explanation,
      confidence: explanation.confidence,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (
      a.game.name.localeCompare(b.game.name) || a.game.id.localeCompare(b.game.id)
    );
  });

  const diversified = diversifyResults(scored, Math.min(limit + 3, scored.length));
  const withExplore = applyExploration({
    selected: diversified.slice(0, limit),
    pool: scored,
    limit,
  });

  const final = withExplore.slice(0, limit);

  if (input.debug && process.env.NODE_ENV === "development") {
    for (const result of final) {
      console.debug(formatDebugScore(result));
    }
  }

  return final;
}
