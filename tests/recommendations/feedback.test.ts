import { describe, expect, it } from "vitest";

import { FEEDBACK_WEIGHTS, feedbackConfig } from "@/lib/recommendations/feedback/config";
import {
  applyFeedbackLearning,
  clampPreference,
  emptyLearnedPreferences,
  isTemporarilyExcluded,
  preferenceToDisplayPercent,
} from "@/lib/recommendations/feedback";
import { computeLearnedScoreAdjustment } from "@/lib/recommendations/feedback/scoring";
import { submitFeedbackSchema } from "@/lib/recommendations/feedback/schema";
import { filterCandidates } from "@/lib/recommendations/filtering";
import { generateRecommendations } from "@/lib/recommendations/generate";
import { scoreGame } from "@/lib/recommendations/scoring";
import type { GameInput, RecommendationContext } from "@/lib/recommendations/types";

function game(
  partial: Partial<GameInput> & Pick<GameInput, "id" | "name">,
): GameInput {
  return {
    genres: [],
    tags: [],
    rating: null,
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

const basePrefs = {
  mood: "any" as const,
  sessionLength: "any" as const,
  multiplayer: "either" as const,
  genres: [] as string[],
  surpriseMe: false,
};

describe("submitFeedbackSchema", () => {
  it("accepts valid feedback", () => {
    const parsed = submitFeedbackSchema.safeParse({
      recommendationId: "550e8400-e29b-41d4-a716-446655440000",
      feedbackType: "NOT_INTERESTED",
      excludeGameIds: [],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid feedback types", () => {
    const parsed = submitFeedbackSchema.safeParse({
      recommendationId: "550e8400-e29b-41d4-a716-446655440000",
      feedbackType: "HATES_EVERYTHING",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("applyFeedbackLearning", () => {
  const cyberpunk = {
    id: "cp",
    genres: ["role-playing-rpg", "action"],
    tags: ["open-world"],
    estimatedSessionMinutes: 180,
    playtimeMinutes: 40,
  };

  it("creates a strong negative game signal for not interested", () => {
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "NOT_INTERESTED",
      cyberpunk,
    );
    expect(result.learned.gameSignals.cp?.weight).toBeLessThanOrEqual(-0.95);
    expect(result.userGameStatus).toBe("NOT_INTERESTED");
    expect(result.dismissHistory).toBe(true);
    expect(result.learned.genreWeights.rpg ?? 0).toBe(0);
  });

  it("modifies genre preferences for genre dislike without wiping siblings", () => {
    const first = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "GENRE_DISLIKE",
      cyberpunk,
    );
    expect(first.learned.genreWeights.rpg).toBeCloseTo(
      FEEDBACK_WEIGHTS.GENRE_DISLIKE,
    );
    expect(Math.abs(first.learned.genreWeights.action ?? 0)).toBeLessThan(
      Math.abs(first.learned.genreWeights.rpg ?? 0),
    );

    const second = applyFeedbackLearning(
      first.learned,
      "GENRE_DISLIKE",
      {
        id: "horror1",
        genres: ["horror"],
        tags: [],
        estimatedSessionMinutes: 60,
        playtimeMinutes: 0,
      },
    );
    expect(second.learned.genreWeights.horror).toBeCloseTo(
      FEEDBACK_WEIGHTS.GENRE_DISLIKE,
    );
  });

  it("affects session length bias for too long", () => {
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "TOO_LONG",
      cyberpunk,
    );
    expect(result.learned.sessionLengthBias).toBeCloseTo(
      FEEDBACK_WEIGHTS.TOO_LONG,
    );
    expect(result.userGameStatus).toBeNull();
  });

  it("affects difficulty preference for too difficult", () => {
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "TOO_DIFFICULT",
      cyberpunk,
    );
    expect(result.learned.difficultyPreference).toBeCloseTo(
      FEEDBACK_WEIGHTS.TOO_DIFFICULT,
    );
  });

  it("does not modify permanent preferences for not in mood", () => {
    const now = new Date("2026-08-09T00:00:00Z");
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "NOT_IN_MOOD",
      cyberpunk,
      now,
    );
    expect(result.learned.genreWeights).toEqual({});
    expect(result.learned.difficultyPreference).toBe(0);
    expect(result.learned.sessionLengthBias).toBe(0);
    expect(result.learned.profile?.genres ?? {}).toEqual({});
    expect(result.dismissHistory).toBe(false);
    expect(isTemporarilyExcluded(result.learned, "cp", now)).toBe(true);

    const later = new Date(
      now.getTime() + (feedbackConfig.notInMoodDays + 1) * 86400000,
    );
    expect(isTemporarilyExcluded(result.learned, "cp", later)).toBe(false);
  });

  it("writes genre dislike into the v2 preference profile", () => {
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "GENRE_DISLIKE",
      cyberpunk,
    );
    expect(result.learned.version).toBe(2);
    expect(result.learned.profile?.genres.rpg?.value).toBeLessThan(0);
    expect(result.learned.profile?.genres.rpg?.confidence).toBeGreaterThan(0);
  });

  it("marks completed games for hard exclusion", () => {
    const result = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "COMPLETED",
      cyberpunk,
    );
    expect(result.userGameStatus).toBe("COMPLETED");
    expect(result.dismissHistory).toBe(true);
  });

  it("increases confidence with repeated feedback and stays bounded", () => {
    let learned = emptyLearnedPreferences();
    for (let i = 0; i < 8; i += 1) {
      learned = applyFeedbackLearning(learned, "GENRE_DISLIKE", {
        id: `h${i}`,
        genres: ["horror"],
        tags: [],
        estimatedSessionMinutes: 40,
        playtimeMinutes: 0,
      }).learned;
    }
    expect(learned.genreWeights.horror).toBeGreaterThanOrEqual(
      feedbackConfig.preferenceMin,
    );
    expect(learned.genreWeights.horror).toBeLessThanOrEqual(
      feedbackConfig.preferenceMax,
    );
    expect(learned.genreWeights.horror).toBe(-1);
  });

  it("clamps preference values", () => {
    expect(clampPreference(-2)).toBe(-1);
    expect(clampPreference(2)).toBe(1);
  });
});

describe("recommendation integration with feedback", () => {
  it("excludes session rejected and completed games", () => {
    const games = [
      game({ id: "a", name: "A", genres: ["rpg"] }),
      game({ id: "b", name: "B", genres: ["rpg"], status: "COMPLETED" }),
      game({ id: "c", name: "C", genres: ["rpg"] }),
    ];
    const filtered = filterCandidates(games, {
      preferences: basePrefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
      sessionExcludedGameIds: ["a"],
    });
    expect(filtered.map((item) => item.id)).toEqual(["c"]);
  });

  it("expires temporary rejections", () => {
    const now = new Date("2026-08-09T00:00:00Z");
    const learned = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "NOT_IN_MOOD",
      {
        id: "a",
        genres: ["rpg"],
        tags: [],
        estimatedSessionMinutes: 60,
        playtimeMinutes: 10,
      },
      now,
    ).learned;

    const during = filterCandidates(
      [game({ id: "a", name: "A" }), game({ id: "b", name: "B" })],
      {
        preferences: basePrefs,
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
        learned,
        now,
      },
    );
    expect(during.map((item) => item.id)).toEqual(["b"]);

    const after = filterCandidates(
      [game({ id: "a", name: "A" }), game({ id: "b", name: "B" })],
      {
        preferences: basePrefs,
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
        learned,
        now: new Date(now.getTime() + 10 * 86400000),
      },
    );
    expect(after.map((item) => item.id).sort()).toEqual(["a", "b"]);
  });

  it("applies negative learned preferences to ranking without wiping a genre", () => {
    const learned = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "GENRE_DISLIKE",
      {
        id: "horror1",
        genres: ["horror"],
        tags: [],
        estimatedSessionMinutes: 60,
        playtimeMinutes: 0,
      },
    ).learned;

    const horror = game({
      id: "h",
      name: "Horror",
      genres: ["horror"],
      rating: 90,
    });
    const rpg = game({
      id: "r",
      name: "Rpg",
      genres: ["rpg"],
      rating: 90,
    });

    const context: RecommendationContext = {
      preferences: { ...basePrefs, genres: ["horror", "rpg"] },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
      learned,
    };

    const horrorScore = scoreGame(horror, context).score;
    const rpgScore = scoreGame(rpg, context).score;
    expect(horrorScore).toBeLessThan(rpgScore);

    const adjustment = computeLearnedScoreAdjustment(horror, learned);
    expect(adjustment).toBeLessThan(0);
    expect(Math.abs(adjustment)).toBeLessThanOrEqual(18);
  });

  it("keeps explicit questionnaire genre bonus stronger than one weak learned hit", () => {
    const learned = applyFeedbackLearning(
      emptyLearnedPreferences(),
      "GENRE_DISLIKE",
      {
        id: "rpg1",
        genres: ["rpg"],
        tags: [],
        estimatedSessionMinutes: 60,
        playtimeMinutes: 0,
      },
    ).learned;

    const preferred = scoreGame(
      game({ id: "1", name: "Preferred RPG", genres: ["rpg"], rating: 80 }),
      {
        preferences: { ...basePrefs, genres: ["rpg"] },
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
        learned,
      },
    );
    expect(preferred.breakdown.genre).toBeGreaterThan(
      Math.abs(preferred.breakdown.learnedFeedback),
    );
  });

  it("does not immediately re-show a session-rejected game", () => {
    const games = [
      game({ id: "a", name: "Alpha", genres: ["rpg"], rating: 95 }),
      game({ id: "b", name: "Beta", genres: ["rpg"], rating: 90 }),
    ];
    const recs = generateRecommendations(games, {
      preferences: { ...basePrefs, genres: ["rpg"] },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
      sessionExcludedGameIds: ["a"],
    });
    expect(recs[0]?.game.id).toBe("b");
    expect(recs.every((rec) => rec.game.id !== "a")).toBe(true);
  });
});

describe("preferenceToDisplayPercent", () => {
  it("maps -1..1 onto 0..100", () => {
    expect(preferenceToDisplayPercent(-1)).toBe(0);
    expect(preferenceToDisplayPercent(0)).toBe(50);
    expect(preferenceToDisplayPercent(1)).toBe(100);
  });
});
