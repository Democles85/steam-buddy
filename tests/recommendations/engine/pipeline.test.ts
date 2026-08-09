import { describe, expect, it } from "vitest";

import {
  applyExploration,
  assertWeightsSumToOne,
  diversifyResults,
  evaluateRecommendationEvents,
  runRecommendationPipeline,
  selectStrategy,
  strategyWeights,
} from "@/lib/recommendations/engine";
import { computeFreshness } from "@/lib/recommendations/engine/features/freshness";
import { hardFilterCandidates } from "@/lib/recommendations/engine/filters";
import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";
import { applyFeedbackLearning } from "@/lib/recommendations/feedback";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";
import type { RecommendationResult } from "@/lib/recommendations/engine/types";

function game(partial: Partial<GameInput> & Pick<GameInput, "id" | "name">): GameInput {
  return {
    genres: [],
    tags: [],
    rating: 70,
    playtimeMinutes: 0,
    lastPlayedAt: null,
    isMultiplayer: false,
    estimatedSessionMinutes: 60,
    coverUrl: null,
    steamAppId: 1,
    status: "UNPLAYED",
    ...partial,
  };
}

const basePrefs: UserPreferences = {
  mood: "any",
  sessionLength: "any",
  multiplayer: "either",
  genres: [],
  surpriseMe: false,
};

function stubResult(input: {
  id: string;
  genres?: string[];
  score?: number;
  novelty?: number;
}): RecommendationResult {
  const g = game({
    id: input.id,
    name: input.id,
    genres: input.genres ?? ["rpg"],
  });
  const score = input.score ?? 50;
  return {
    game: g,
    score,
    strategy: "BALANCED",
    breakdown: {
      components: {
        preferenceFit: 70,
        behavioralFit: 50,
        contextualFit: 50,
        backlogFit: 50,
        quality: 50,
        novelty: input.novelty ?? 50,
        freshness: 80,
        feedbackFit: 100,
      },
      weights: strategyWeights.BALANCED,
      weightedComponents: strategyWeights.BALANCED,
      penalties: {},
      finalScore: score,
      signals: {
        matchedGenres: [],
        matchedTags: [],
        matchedMood: null,
        moodConflict: false,
        sessionLengthMatched: false,
        sessionLengthPreference: null,
        multiplayerMatched: false,
        multiplayerPreference: null,
        backlogClass: "UNPLAYED",
        daysSinceLastPlayed: null,
        daysSinceShown: null,
        playtimeMinutes: 0,
        rating: 70,
        noveltyDistance: 0.5,
      },
    },
    explanation: { reasons: [], summary: "", confidence: 0 },
    exploration: false,
    confidence: 0,
  };
}

describe("strategy weights", () => {
  it("sums to one for every strategy", () => {
    for (const weights of Object.values(strategyWeights)) {
      expect(assertWeightsSumToOne(weights)).toBe(true);
    }
  });

  it("selects strategies deterministically", () => {
    expect(
      selectStrategy({
        preferences: { ...basePrefs, surpriseMe: true },
        libraryStats: {
          totalLibrary: 40,
          backlogSize: 10,
          completed: 5,
          abandoned: 2,
          unplayed: 8,
        },
      }),
    ).toBe("DISCOVERY");

    expect(
      selectStrategy({
        preferences: { ...basePrefs, mood: "relaxing" },
        libraryStats: {
          totalLibrary: 40,
          backlogSize: 10,
          completed: 5,
          abandoned: 2,
          unplayed: 8,
        },
      }),
    ).toBe("COMFORT");

    expect(
      selectStrategy({
        preferences: basePrefs,
        libraryStats: {
          totalLibrary: 40,
          backlogSize: 30,
          completed: 2,
          abandoned: 1,
          unplayed: 25,
        },
      }),
    ).toBe("BACKLOG");

    expect(
      selectStrategy({
        preferences: basePrefs,
        libraryStats: {
          totalLibrary: 40,
          backlogSize: 5,
          completed: 10,
          abandoned: 2,
          unplayed: 3,
        },
        forced: "CHALLENGE",
      }),
    ).toBe("CHALLENGE");
  });

  it("raises backlogFit weight for BACKLOG vs BALANCED", () => {
    expect(strategyWeights.BACKLOG.backlogFit).toBeGreaterThan(
      strategyWeights.BALANCED.backlogFit,
    );
    expect(strategyWeights.DISCOVERY.novelty).toBeGreaterThan(
      strategyWeights.BALANCED.novelty,
    );
    expect(strategyWeights.COMFORT.contextualFit).toBeGreaterThan(
      strategyWeights.BALANCED.contextualFit,
    );
  });
});

describe("hard filters", () => {
  it("removes completed, session-excluded, and temporary rejects", () => {
    const now = new Date("2026-08-09T00:00:00Z");
    const learned = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "NOT_IN_MOOD",
      {
        id: "temp",
        genres: ["rpg"],
        tags: [],
        estimatedSessionMinutes: 40,
        playtimeMinutes: 0,
      },
      now,
    ).learned;

    const filtered = hardFilterCandidates(
      [
        game({ id: "ok", name: "Ok" }),
        game({ id: "done", name: "Done", status: "COMPLETED" }),
        game({ id: "sess", name: "Sess" }),
        game({ id: "temp", name: "Temp" }),
      ],
      {
        preferences: basePrefs,
        learned,
        excludedGameIds: [],
        sessionExcludedGameIds: ["sess"],
        strategy: "BALANCED",
        now,
      },
    );
    expect(filtered.map((g) => g.id)).toEqual(["ok"]);
  });
});

describe("freshness", () => {
  it("decays recently shown games", () => {
    const now = new Date("2026-08-09T00:00:00Z");
    const recent = computeFreshness(game({ id: "a", name: "A" }), {
      preferences: basePrefs,
      learned: emptyLearnedPreferences(),
      profile: {
        genres: {},
        tags: {},
        difficulty: { value: 0, confidence: 0 },
        gameLength: { value: 0, confidence: 0 },
        multiplayer: { value: 0, confidence: 0 },
      },
      strategy: "BALANCED",
      weights: strategyWeights.BALANCED,
      centroid: { genres: {}, tags: {} },
      historyByGame: new Map([["a", new Date("2026-08-08T00:00:00Z")]]),
      now,
      libraryStats: {
        totalLibrary: 1,
        backlogSize: 1,
        completed: 0,
        abandoned: 0,
        unplayed: 1,
      },
    });
    const fresh = computeFreshness(game({ id: "b", name: "B" }), {
      preferences: basePrefs,
      learned: emptyLearnedPreferences(),
      profile: {
        genres: {},
        tags: {},
        difficulty: { value: 0, confidence: 0 },
        gameLength: { value: 0, confidence: 0 },
        multiplayer: { value: 0, confidence: 0 },
      },
      strategy: "BALANCED",
      weights: strategyWeights.BALANCED,
      centroid: { genres: {}, tags: {} },
      historyByGame: new Map(),
      now,
      libraryStats: {
        totalLibrary: 1,
        backlogSize: 1,
        completed: 0,
        abandoned: 0,
        unplayed: 1,
      },
    });
    expect(recent.score).toBeLessThan(fresh.score);
    expect(recent.penalty).toBeGreaterThan(0);
  });
});

describe("diversity and exploration", () => {
  it("limits same-genre flooding after the protected top pick", () => {
    const ranked = [
      stubResult({ id: "1", genres: ["rpg"], score: 100 }),
      stubResult({ id: "2", genres: ["rpg"], score: 99 }),
      stubResult({ id: "3", genres: ["rpg"], score: 98 }),
      stubResult({ id: "4", genres: ["racing"], score: 90 }),
      stubResult({ id: "5", genres: ["rpg"], score: 89 }),
    ];
    const diversified = diversifyResults(ranked, 4);
    expect(diversified[0]?.game.id).toBe("1");
    expect(diversified.some((r) => r.game.genres[0] === "racing")).toBe(true);
  });

  it("can inject an exploration slot above min compatibility", () => {
    const selected = [
      stubResult({ id: "a", score: 90, genres: ["rpg"] }),
      stubResult({ id: "b", score: 80, genres: ["rpg"] }),
      stubResult({ id: "c", score: 70, genres: ["rpg"] }),
      stubResult({ id: "d", score: 60, genres: ["rpg"] }),
      stubResult({ id: "e", score: 55, genres: ["rpg"] }),
    ];
    const explorer = stubResult({
      id: "x",
      score: 50,
      genres: ["indie"],
      novelty: 90,
    });
    explorer.breakdown.components.preferenceFit = 70;
    explorer.breakdown.components.contextualFit = 70;
    const next = applyExploration({
      selected,
      pool: [...selected, explorer],
      limit: 5,
    });
    expect(next.some((r) => r.exploration && r.game.id === "x")).toBe(true);
  });
});

describe("pipeline explanations", () => {
  it("only explains from real feature signals", () => {
    const results = runRecommendationPipeline({
      games: [
        game({
          id: "1",
          name: "Divinity",
          genres: ["role-playing-rpg"],
          playtimeMinutes: 0,
          rating: 90,
        }),
      ],
      preferences: { ...basePrefs, genres: ["rpg"] },
      learned: emptyLearnedPreferences(),
      excludedGameIds: [],
      history: [],
      limit: 1,
    });
    const reasons = results[0]?.explanation.reasons ?? [];
    expect(reasons.some((r) => r.type === "GENRE_MATCH")).toBe(true);
    expect(results[0]?.explanation.summary.toLowerCase()).not.toContain(
      "we think you might enjoy",
    );
  });
});

describe("evaluateRecommendationEvents", () => {
  it("computes acceptance metrics without mutating weights", () => {
    const report = evaluateRecommendationEvents([
      { score: 80, strategy: "BALANCED", action: "saved" },
      { score: 60, strategy: "BALANCED", feedback: "NOT_INTERESTED" },
      { score: 70, strategy: "BACKLOG", action: "played", confidence: 0.8 },
    ]);
    expect(report.total).toBe(3);
    expect(report.acceptanceRate).toBeCloseTo(2 / 3);
    expect(report.rejectionRate).toBeCloseTo(1 / 3);
    expect(report.acceptanceByStrategy.BALANCED?.accepted).toBe(1);
  });
});
