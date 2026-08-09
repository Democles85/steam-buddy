import { describe, expect, it } from "vitest";

import { filterCandidates } from "@/lib/recommendations/filtering";
import { generateRecommendations } from "@/lib/recommendations/generate";
import { scoreGame } from "@/lib/recommendations/scoring";
import type { GameInput, RecommendationContext } from "@/lib/recommendations/types";

function game(partial: Partial<GameInput> & Pick<GameInput, "id" | "name">): GameInput {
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

describe("filterCandidates", () => {
  it("removes excluded games", () => {
    const games = [game({ id: "a", name: "A" }), game({ id: "b", name: "B" })];
    const filtered = filterCandidates(games, {
      preferences: basePrefs,
      excludedGameIds: ["a"],
      recentlyRecommendedGameIds: [],
    });
    expect(filtered.map((g) => g.id)).toEqual(["b"]);
  });

  it("applies multiplayer hard filter", () => {
    const games = [
      game({ id: "sp", name: "SP", isMultiplayer: false }),
      game({ id: "mp", name: "MP", isMultiplayer: true }),
    ];
    const filtered = filterCandidates(games, {
      preferences: { ...basePrefs, multiplayer: "single" },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    });
    expect(filtered.map((g) => g.id)).toEqual(["sp"]);
  });
});

describe("scoreGame (engine features)", () => {
  it("rewards genre matches", () => {
    const context: RecommendationContext = {
      preferences: { ...basePrefs, genres: ["rpg"] },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    };
    const matched = scoreGame(
      game({ id: "1", name: "RPG", genres: ["role-playing-rpg"] }),
      context,
    );
    const other = scoreGame(
      game({ id: "2", name: "Racing", genres: ["racing"] }),
      context,
    );
    expect(matched.breakdown.genre).toBeGreaterThan(0);
    expect(matched.signals.matchedGenreLabels.length).toBeGreaterThan(0);
    expect(matched.score).toBeGreaterThan(other.score);
  });

  it("rewards tag/mood matches", () => {
    const context: RecommendationContext = {
      preferences: { ...basePrefs, mood: "relaxing" },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    };
    const result = scoreGame(
      game({ id: "1", name: "Cozy", tags: ["cozy", "relaxing"] }),
      context,
    );
    expect(result.breakdown.mood).toBeGreaterThan(0);
    expect(result.signals.matchedMood).toBe("relaxing");
  });

  it("does not treat atmospheric horror as relaxing", () => {
    const context: RecommendationContext = {
      preferences: { ...basePrefs, mood: "relaxing" },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    };
    const horror = scoreGame(
      game({
        id: "re7",
        name: "Resident Evil 7",
        genres: ["adventure", "horror"],
        tags: ["atmospheric", "survival-horror", "horror"],
        playtimeMinutes: 0,
        rating: 90,
      }),
      context,
    );
    const cozy = scoreGame(
      game({
        id: "cozy",
        name: "Stardew-like",
        genres: ["simulator"],
        tags: ["cozy", "farming", "relaxing"],
        playtimeMinutes: 0,
        rating: 80,
      }),
      context,
    );

    expect(horror.signals.matchedMood).toBeNull();
    expect(horror.breakdown.mood).toBeLessThan(cozy.breakdown.mood);
    expect(cozy.score).toBeGreaterThan(horror.score);
  });

  it("rewards session length fit", () => {
    const context: RecommendationContext = {
      preferences: { ...basePrefs, sessionLength: "under_30" },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    };
    const fit = scoreGame(
      game({ id: "1", name: "Short", estimatedSessionMinutes: 25 }),
      context,
    );
    const long = scoreGame(
      game({ id: "2", name: "Long", estimatedSessionMinutes: 180 }),
      context,
    );
    expect(fit.breakdown.sessionLength).toBeGreaterThan(
      long.breakdown.sessionLength,
    );
    expect(fit.signals.sessionLengthMatched).toBe(true);
  });

  it("applies recently recommended freshness penalty", () => {
    const now = new Date("2026-08-08T12:00:00Z");
    const result = scoreGame(game({ id: "1", name: "Again" }), {
      preferences: basePrefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: ["1"],
      history: [{ gameId: "1", shownAt: now }],
      now,
    });
    expect(result.breakdown.recentlyRecommendedPenalty).toBeLessThan(0);
  });

  it("bonuses unplayed games via backlog fit", () => {
    const unplayed = scoreGame(game({ id: "1", name: "New", playtimeMinutes: 0 }), {
      preferences: basePrefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    });
    const played = scoreGame(game({ id: "2", name: "Old", playtimeMinutes: 500 }), {
      preferences: basePrefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    });
    expect(unplayed.breakdown.playtime).toBeGreaterThan(played.breakdown.playtime);
  });
});

describe("generateRecommendations", () => {
  it("returns empty for empty libraries", () => {
    expect(
      generateRecommendations([], {
        preferences: basePrefs,
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
      }),
    ).toEqual([]);
  });

  it("returns empty when everything is excluded", () => {
    const games = [game({ id: "a", name: "A" })];
    expect(
      generateRecommendations(games, {
        preferences: basePrefs,
        excludedGameIds: ["a"],
        recentlyRecommendedGameIds: [],
      }),
    ).toEqual([]);
  });

  it("ranks consistently and deterministically", () => {
    const games = [
      game({ id: "b", name: "Beta", genres: ["rpg"], rating: 90 }),
      game({ id: "a", name: "Alpha", genres: ["rpg"], rating: 90 }),
      game({ id: "c", name: "Racing", genres: ["racing"], rating: 50 }),
    ];
    const context: RecommendationContext = {
      preferences: { ...basePrefs, genres: ["rpg"] },
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
    };
    const first = generateRecommendations(games, context);
    const second = generateRecommendations([...games].reverse(), context);
    expect(first.map((r) => r.game.id)).toEqual(second.map((r) => r.game.id));
    expect(first[0]?.game.genres).toContain("rpg");
  });

  it("includes structured explanations from recommendation signals", () => {
    const recs = generateRecommendations(
      [game({ id: "1", name: "Divinity", genres: ["role-playing-rpg"], playtimeMinutes: 0 })],
      {
        preferences: { ...basePrefs, genres: ["rpg"] },
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
      },
    );
    const explanation = recs[0]?.explanation;
    expect(explanation?.reasons.some((r) => r.type === "GENRE_MATCH")).toBe(true);
    expect(explanation?.summary.length).toBeGreaterThan(20);
    expect(explanation?.summary.toLowerCase()).not.toContain(
      "we think you might enjoy",
    );
  });

  it("exposes strategy and scoring metadata", () => {
    const recs = generateRecommendations(
      [game({ id: "1", name: "Divinity", genres: ["rpg"], playtimeMinutes: 0 })],
      {
        preferences: { ...basePrefs, mood: "relaxing" },
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
      },
    );
    expect(recs[0]?.strategy).toBe("COMFORT");
    expect(recs[0]?.scoring?.components.contextualFit).toBeGreaterThan(0);
  });
});
