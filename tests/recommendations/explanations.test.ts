import { describe, expect, it } from "vitest";

import { explanationConfig } from "@/lib/recommendations/explanation-config";
import {
  FALLBACK_SUMMARY,
  buildRecommendationExplanation,
  buildSummary,
  dedupeReasons,
  generateCandidateReasons,
  parseExplanation,
  selectTopReasons,
  serializeExplanation,
} from "@/lib/recommendations/explanations";
import type {
  GameInput,
  RecommendationExplanationContext,
  RecommendationReason,
  ScoreBreakdown,
  ScoreSignals,
  UserPreferences,
} from "@/lib/recommendations/types";

function game(partial: Partial<GameInput> = {}): GameInput {
  return {
    id: "g1",
    name: "Test Game",
    genres: ["rpg"],
    tags: [],
    rating: null,
    playtimeMinutes: 0,
    lastPlayedAt: null,
    isMultiplayer: false,
    estimatedSessionMinutes: 60,
    coverUrl: null,
    steamAppId: 1,
    ...partial,
  };
}

function emptyBreakdown(overrides: Partial<ScoreBreakdown> = {}): ScoreBreakdown {
  return {
    genre: 0,
    tag: 0,
    mood: 0,
    sessionLength: 0,
    multiplayer: 0,
    rating: 0,
    playtime: 0,
    recentlyPlayedPenalty: 0,
    recentlyRecommendedPenalty: 0,
    learnedFeedback: 0,
    ...overrides,
  };
}

function emptySignals(overrides: Partial<ScoreSignals> = {}): ScoreSignals {
  return {
    matchedGenreLabels: [],
    matchedMood: null,
    sessionLengthMatched: false,
    sessionLengthPreference: null,
    multiplayerMatched: false,
    multiplayerPreference: null,
    daysSinceLastPlayed: null,
    playtimeMinutes: 0,
    rating: null,
    ...overrides,
  };
}

const basePrefs: UserPreferences = {
  mood: "any",
  sessionLength: "any",
  multiplayer: "either",
  genres: [],
  surpriseMe: false,
};

function ctx(
  overrides: Partial<RecommendationExplanationContext> = {},
): RecommendationExplanationContext {
  return {
    game: game(),
    preferences: basePrefs,
    breakdown: emptyBreakdown(),
    signals: emptySignals(),
    ...overrides,
  };
}

function reason(
  type: RecommendationReason["type"],
  priority: number,
  weight = 10,
  title?: string,
): RecommendationReason {
  return {
    type,
    title: title ?? type,
    description: `${type} description`,
    weight,
    priority,
  };
}

describe("generateCandidateReasons", () => {
  it("generates a genre match reason", () => {
    const reasons = generateCandidateReasons(
      ctx({
        preferences: { ...basePrefs, genres: ["rpg"] },
        breakdown: emptyBreakdown({ genre: 25 }),
        signals: emptySignals({ matchedGenreLabels: ["RPGs"] }),
      }),
    );
    expect(reasons.some((r) => r.type === "GENRE_MATCH")).toBe(true);
    expect(reasons.find((r) => r.type === "GENRE_MATCH")?.description).toContain(
      "RPGs",
    );
  });

  it("generates a tag match reason when genre match is absent", () => {
    const reasons = generateCandidateReasons(
      ctx({
        preferences: { ...basePrefs, genres: ["rpg"] },
        breakdown: emptyBreakdown({ tag: 8 }),
        signals: emptySignals({ matchedGenreLabels: [] }),
      }),
    );
    expect(reasons.some((r) => r.type === "TAG_MATCH")).toBe(true);
  });

  it("generates a mood match reason", () => {
    const reasons = generateCandidateReasons(
      ctx({
        preferences: { ...basePrefs, mood: "story" },
        breakdown: emptyBreakdown({ mood: 15 }),
        signals: emptySignals({ matchedMood: "story" }),
      }),
    );
    const mood = reasons.find((r) => r.type === "MOOD_MATCH");
    expect(mood).toBeDefined();
    expect(mood?.description.toLowerCase()).toContain("story-driven");
  });

  it("generates a session length reason only with reliable session data", () => {
    const withData = generateCandidateReasons(
      ctx({
        game: game({ estimatedSessionMinutes: 45 }),
        preferences: { ...basePrefs, sessionLength: "30_60" },
        breakdown: emptyBreakdown({ sessionLength: 18 }),
        signals: emptySignals({
          sessionLengthMatched: true,
          sessionLengthPreference: "30_60",
        }),
      }),
    );
    expect(withData.some((r) => r.type === "SESSION_LENGTH")).toBe(true);

    const withoutEstimate = generateCandidateReasons(
      ctx({
        game: game({ estimatedSessionMinutes: null }),
        preferences: { ...basePrefs, sessionLength: "30_60" },
        breakdown: emptyBreakdown({ sessionLength: 18 }),
        signals: emptySignals({
          sessionLengthMatched: true,
          sessionLengthPreference: "30_60",
        }),
      }),
    );
    expect(withoutEstimate.some((r) => r.type === "SESSION_LENGTH")).toBe(false);
  });

  it("calculates recently played days correctly", () => {
    const reasons = generateCandidateReasons(
      ctx({
        signals: emptySignals({
          daysSinceLastPlayed: 47,
          playtimeMinutes: 200,
        }),
      }),
    );
    const recent = reasons.find((r) => r.type === "NOT_RECENTLY_PLAYED");
    expect(recent?.description).toContain("47 days");
  });

  it("generates a low playtime reason below the threshold", () => {
    const reasons = generateCandidateReasons(
      ctx({
        breakdown: emptyBreakdown({ playtime: 8 }),
        signals: emptySignals({ playtimeMinutes: 38 }),
      }),
    );
    const low = reasons.find((r) => r.type === "LOW_PLAYTIME");
    expect(low?.description).toContain("38 minutes");
  });

  it("does not generate low playtime at or above the threshold", () => {
    const reasons = generateCandidateReasons(
      ctx({
        breakdown: emptyBreakdown({ playtime: 8 }),
        signals: emptySignals({
          playtimeMinutes: explanationConfig.lowPlaytimeThresholdMinutes,
        }),
      }),
    );
    expect(reasons.some((r) => r.type === "LOW_PLAYTIME")).toBe(false);
  });

  it("generates high rating only above the configured threshold", () => {
    const above = generateCandidateReasons(
      ctx({
        breakdown: emptyBreakdown({ rating: 9 }),
        signals: emptySignals({
          rating: explanationConfig.highRatingThreshold,
        }),
      }),
    );
    expect(above.some((r) => r.type === "HIGH_RATING")).toBe(true);

    const below = generateCandidateReasons(
      ctx({
        breakdown: emptyBreakdown({ rating: 7 }),
        signals: emptySignals({
          rating: explanationConfig.highRatingThreshold - 1,
        }),
      }),
    );
    expect(below.some((r) => r.type === "HIGH_RATING")).toBe(false);
  });

  it("does not invent reasons from missing preferences", () => {
    const reasons = generateCandidateReasons(
      ctx({
        preferences: basePrefs,
        breakdown: emptyBreakdown({ genre: 25, mood: 15 }),
        signals: emptySignals(),
      }),
    );
    expect(reasons.some((r) => r.type === "GENRE_MATCH")).toBe(false);
    expect(reasons.some((r) => r.type === "MOOD_MATCH")).toBe(false);
  });

  it("does not invent reasons from missing metadata", () => {
    const reasons = generateCandidateReasons(
      ctx({
        game: game({
          estimatedSessionMinutes: null,
          isMultiplayer: null,
          rating: null,
          lastPlayedAt: null,
        }),
        preferences: {
          ...basePrefs,
          sessionLength: "30_60",
          multiplayer: "single",
        },
        breakdown: emptyBreakdown({
          sessionLength: 15,
          multiplayer: 12,
          rating: 0,
        }),
        signals: emptySignals({
          sessionLengthMatched: false,
          multiplayerMatched: false,
          rating: null,
          daysSinceLastPlayed: null,
        }),
      }),
    );
    expect(reasons.some((r) => r.type === "SESSION_LENGTH")).toBe(false);
    expect(reasons.some((r) => r.type === "MULTIPLAYER_MATCH")).toBe(false);
    expect(reasons.some((r) => r.type === "HIGH_RATING")).toBe(false);
    expect(reasons.some((r) => r.type === "NOT_RECENTLY_PLAYED")).toBe(false);
  });
});

describe("reason selection", () => {
  it("removes duplicate and redundant reasons", () => {
    const deduped = dedupeReasons([
      reason("GENRE_MATCH", 100, 25, "Matches your favorite genres"),
      reason("GENRE_MATCH", 99, 20, "Matches your favorite genres"),
      reason("MOOD_MATCH", 90, 15, "Fits your play style"),
      reason("TAG_MATCH", 40, 8, "Fits your play style"),
    ]);
    expect(deduped.map((r) => r.type)).toEqual(["GENRE_MATCH", "MOOD_MATCH"]);
  });

  it("prioritizes stronger reasons first", () => {
    const selected = selectTopReasons([
      reason("HIGH_RATING", 50, 8),
      reason("GENRE_MATCH", 100, 25),
      reason("SESSION_LENGTH", 85, 15),
    ]);
    expect(selected.map((r) => r.type)).toEqual([
      "GENRE_MATCH",
      "SESSION_LENGTH",
      "HIGH_RATING",
    ]);
  });

  it("respects the maximum number of displayed reasons", () => {
    const selected = selectTopReasons(
      [
        reason("GENRE_MATCH", 100),
        reason("MOOD_MATCH", 90),
        reason("SESSION_LENGTH", 85),
        reason("MULTIPLAYER_MATCH", 70),
        reason("NOT_RECENTLY_PLAYED", 65),
        reason("HIGH_RATING", 50),
      ],
      explanationConfig.maxReasons,
    );
    expect(selected).toHaveLength(explanationConfig.maxReasons);
  });
});

describe("buildRecommendationExplanation", () => {
  it("uses a fallback when no specific reasons exist", () => {
    const explanation = buildRecommendationExplanation(ctx());
    expect(explanation.reasons).toEqual([]);
    expect(explanation.summary).toBe(FALLBACK_SUMMARY);
  });

  it("builds a summary only from selected reasons", () => {
    const explanation = buildRecommendationExplanation(
      ctx({
        preferences: { ...basePrefs, genres: ["rpg"], mood: "story" },
        breakdown: emptyBreakdown({ genre: 25, mood: 15 }),
        signals: emptySignals({
          matchedGenreLabels: ["RPGs"],
          matchedMood: "story",
        }),
      }),
    );
    expect(explanation.reasons.length).toBeGreaterThan(0);
    expect(explanation.summary.toLowerCase()).toContain("genre");
    expect(explanation.summary.toLowerCase()).not.toContain(
      "matches your preferences",
    );
    expect(explanation.confidence).toBeGreaterThan(0);
  });

  it("never references data that is not present in reasons", () => {
    const explanation = buildRecommendationExplanation(
      ctx({
        preferences: { ...basePrefs, genres: ["rpg"] },
        breakdown: emptyBreakdown({ genre: 25 }),
        signals: emptySignals({ matchedGenreLabels: ["RPGs"] }),
      }),
    );
    const summary = buildSummary(explanation.reasons);
    expect(summary.toLowerCase()).not.toContain("community rating");
    expect(summary.toLowerCase()).not.toContain("multiplayer");
  });

  it("round-trips through serialize/parse", () => {
    const original = buildRecommendationExplanation(
      ctx({
        preferences: { ...basePrefs, genres: ["rpg"] },
        breakdown: emptyBreakdown({ genre: 25 }),
        signals: emptySignals({ matchedGenreLabels: ["RPGs"] }),
      }),
    );
    const parsed = parseExplanation(serializeExplanation(original));
    expect(parsed).toEqual(original);
  });

  it("parses legacy plain-text explanations", () => {
    const parsed = parseExplanation("Legacy freeform explanation text.");
    expect(parsed.summary).toBe("Legacy freeform explanation text.");
    expect(parsed.reasons).toEqual([]);
  });
});
