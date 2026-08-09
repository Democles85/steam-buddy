import { describe, expect, it } from "vitest";

import { classifyGame, classifyLibrary } from "@/lib/backlog/classify";
import { calculateBacklogReport } from "@/lib/backlog/calculate";
import { estimateBacklogTime } from "@/lib/backlog/estimates";
import { applyBacklogFilters } from "@/lib/backlog/filters";
import { computeHealthScore } from "@/lib/backlog/score";
import { computeBacklogStatistics } from "@/lib/backlog/statistics";
import type { BacklogGameInput } from "@/lib/backlog/types";
import { filterCandidates } from "@/lib/recommendations/filtering";
import { generateRecommendations } from "@/lib/recommendations/generate";
import type { GameInput } from "@/lib/recommendations/types";

const NOW = new Date("2026-08-09T12:00:00.000Z");

function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
}

function backlogGame(
  partial: Partial<BacklogGameInput> & Pick<BacklogGameInput, "id" | "name">,
): BacklogGameInput {
  return {
    genres: [],
    tags: [],
    rating: null,
    playtimeMinutes: 0,
    lastPlayedAt: null,
    addedAt: daysAgo(30),
    releaseDate: new Date("2020-01-01T00:00:00.000Z"),
    isMultiplayer: false,
    estimatedSessionMinutes: 60,
    coverUrl: null,
    steamAppId: 1,
    status: "UNPLAYED",
    ...partial,
  };
}

function gameInput(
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

const prefs = {
  mood: "any" as const,
  sessionLength: "any" as const,
  multiplayer: "either" as const,
  genres: [] as string[],
  surpriseMe: false,
};

describe("backlog classification", () => {
  it("classifies unplayed below threshold", () => {
    const result = classifyGame(
      backlogGame({ id: "1", name: "A", playtimeMinutes: 12 }),
      { now: NOW, unplayedThresholdMinutes: 30 },
    );
    expect(result.classification).toBe("UNPLAYED");
    expect(result.inBacklog).toBe(true);
  });

  it("classifies started with meaningful playtime", () => {
    const result = classifyGame(
      backlogGame({
        id: "1",
        name: "A",
        playtimeMinutes: 180,
        lastPlayedAt: daysAgo(20),
      }),
      { now: NOW },
    );
    expect(result.classification).toBe("STARTED");
  });

  it("classifies abandoned when last played is old", () => {
    const result = classifyGame(
      backlogGame({
        id: "1",
        name: "A",
        playtimeMinutes: 300,
        lastPlayedAt: daysAgo(120),
      }),
      { now: NOW, abandonedAfterDays: 90 },
    );
    expect(result.classification).toBe("ABANDONED");
  });

  it("does not auto-abandon explicitly playing games", () => {
    const result = classifyGame(
      backlogGame({
        id: "1",
        name: "A",
        playtimeMinutes: 300,
        lastPlayedAt: daysAgo(200),
        status: "PLAYING",
      }),
      { now: NOW },
    );
    expect(result.classification).toBe("PLAYING");
  });

  it("respects completed and not interested", () => {
    expect(
      classifyGame(
        backlogGame({
          id: "1",
          name: "A",
          playtimeMinutes: 10,
          status: "COMPLETED",
        }),
        { now: NOW },
      ).classification,
    ).toBe("COMPLETED");

    expect(
      classifyGame(
        backlogGame({
          id: "2",
          name: "B",
          playtimeMinutes: 400,
          status: "NOT_INTERESTED",
        }),
        { now: NOW },
      ).inBacklog,
    ).toBe(false);
  });
});

describe("backlog statistics", () => {
  it("computes library and backlog ratios", () => {
    const classified = classifyLibrary(
      [
        backlogGame({ id: "1", name: "U", playtimeMinutes: 0 }),
        backlogGame({
          id: "2",
          name: "S",
          playtimeMinutes: 200,
          lastPlayedAt: daysAgo(10),
        }),
        backlogGame({
          id: "3",
          name: "C",
          playtimeMinutes: 500,
          status: "COMPLETED",
        }),
        backlogGame({
          id: "4",
          name: "N",
          status: "NOT_INTERESTED",
        }),
      ],
      { now: NOW },
    );

    const stats = computeBacklogStatistics(classified);
    expect(stats.totalLibrary).toBe(4);
    expect(stats.unplayed).toBe(1);
    expect(stats.completed).toBe(1);
    expect(stats.notInterested).toBe(1);
    expect(stats.backlogSize).toBe(2);
    expect(stats.unplayedPercentage).toBe(25);
    expect(stats.completedPercentage).toBe(25);
  });
});

describe("health score", () => {
  it("returns insufficient data for tiny libraries", () => {
    const stats = computeBacklogStatistics(
      classifyLibrary(
        [backlogGame({ id: "1", name: "A", status: "COMPLETED" })],
        { now: NOW },
      ),
    );
    const health = computeHealthScore(stats);
    expect(health.insufficientData).toBe(true);
    expect(health.score).toBeNull();
  });

  it("normalizes score between 0 and 100", () => {
    const healthy = classifyLibrary(
      Array.from({ length: 20 }, (_, i) =>
        backlogGame({
          id: String(i),
          name: `G${i}`,
          playtimeMinutes: i < 10 ? 600 : 0,
          status: i < 8 ? "COMPLETED" : "UNPLAYED",
          lastPlayedAt: i < 10 ? daysAgo(3) : null,
        }),
      ),
      { now: NOW },
    );
    const healthyScore = computeHealthScore(computeBacklogStatistics(healthy));
    expect(healthyScore.score).toBeGreaterThanOrEqual(0);
    expect(healthyScore.score).toBeLessThanOrEqual(100);

    const messy = classifyLibrary(
      Array.from({ length: 40 }, (_, i) =>
        backlogGame({
          id: String(i),
          name: `M${i}`,
          playtimeMinutes: i < 5 ? 200 : 0,
          lastPlayedAt: i < 5 ? daysAgo(200) : null,
        }),
      ),
      { now: NOW },
    );
    const messyScore = computeHealthScore(computeBacklogStatistics(messy));
    expect(messyScore.score).toBeGreaterThanOrEqual(0);
    expect(messyScore.score).toBeLessThanOrEqual(100);
    expect((messyScore.score ?? 0) < (healthyScore.score ?? 0)).toBe(true);
  });

  it("handles empty libraries", () => {
    const health = computeHealthScore(computeBacklogStatistics([]));
    expect(health.insufficientData).toBe(true);
    expect(health.score).toBeNull();
  });
});

describe("estimated time", () => {
  it("sums known session metadata and builds daily equivalents", () => {
    const classified = classifyLibrary(
      [
        backlogGame({
          id: "1",
          name: "A",
          estimatedSessionMinutes: 120,
        }),
        backlogGame({
          id: "2",
          name: "B",
          estimatedSessionMinutes: 60,
        }),
        backlogGame({
          id: "3",
          name: "C",
          estimatedSessionMinutes: null,
        }),
      ],
      { now: NOW },
    );
    const estimate = estimateBacklogTime(classified);
    expect(estimate.methodology).toBe("session_metadata");
    expect(estimate.sessionHoursKnown).toBe(3);
    expect(estimate.gamesWithEstimate).toBe(2);
    expect(estimate.gamesWithoutEstimate).toBe(1);
    expect(estimate.dailyEquivalents[0]?.days).toBe(3);
    expect(estimate.dailyEquivalents[0]?.years).toBe(0);
  });

  it("reports unavailable when no session metadata exists", () => {
    const classified = classifyLibrary(
      [
        backlogGame({
          id: "1",
          name: "A",
          estimatedSessionMinutes: null,
        }),
      ],
      { now: NOW },
    );
    expect(estimateBacklogTime(classified).methodology).toBe("unavailable");
  });
});

describe("filtering", () => {
  it("filters by genre, status, and playtime", () => {
    const classified = classifyLibrary(
      [
        backlogGame({
          id: "1",
          name: "RPG",
          genres: ["role-playing-rpg"],
          playtimeMinutes: 0,
        }),
        backlogGame({
          id: "2",
          name: "Action",
          genres: ["shooter"],
          playtimeMinutes: 400,
          lastPlayedAt: daysAgo(5),
        }),
        backlogGame({
          id: "3",
          name: "Done",
          genres: ["role-playing-rpg"],
          status: "COMPLETED",
          playtimeMinutes: 800,
        }),
      ],
      { now: NOW },
    );

    const filtered = applyBacklogFilters(classified, {
      status: "UNPLAYED",
      genre: "role-playing-rpg",
      maxPlaytimeHours: 30,
    });
    expect(filtered.map((g) => g.id)).toEqual(["1"]);
  });
});

describe("recommendation integration", () => {
  it("excludes completed and not interested in backlog mode", () => {
    const games = [
      gameInput({ id: "1", name: "Backlog", playtimeMinutes: 0 }),
      gameInput({
        id: "2",
        name: "Done",
        status: "COMPLETED",
        playtimeMinutes: 500,
      }),
      gameInput({
        id: "3",
        name: "Nope",
        status: "NOT_INTERESTED",
        playtimeMinutes: 10,
      }),
    ];

    const filtered = filterCandidates(games, {
      preferences: prefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
      mode: "backlog",
      now: NOW,
    });
    expect(filtered.map((g) => g.id)).toEqual(["1"]);
  });

  it("respects temporary rejections via learned prefs", () => {
    const games = [
      gameInput({ id: "keep", name: "Keep" }),
      gameInput({ id: "skip", name: "Skip" }),
    ];
    const filtered = filterCandidates(games, {
      preferences: prefs,
      excludedGameIds: [],
      recentlyRecommendedGameIds: [],
      mode: "backlog",
      now: NOW,
      learned: {
        genreWeights: {},
        difficultyPreference: 0,
        sessionLengthBias: 0,
        gameSignals: {
          skip: {
            weight: -0.5,
            temporaryUntil: "2099-01-01T00:00:00.000Z",
          },
        },
      },
    });
    expect(filtered.map((g) => g.id)).toEqual(["keep"]);
  });

  it("uses the existing recommendation engine for backlog picks", () => {
    const games = [
      gameInput({
        id: "a",
        name: "Alpha",
        genres: ["rpg"],
        playtimeMinutes: 0,
      }),
      gameInput({
        id: "b",
        name: "Beta",
        genres: ["rpg"],
        status: "COMPLETED",
        playtimeMinutes: 900,
      }),
    ];
    const recs = generateRecommendations(
      games,
      {
        preferences: { ...prefs, genres: ["rpg"] },
        excludedGameIds: [],
        recentlyRecommendedGameIds: [],
        mode: "backlog",
        now: NOW,
      },
      { limit: 1 },
    );
    expect(recs).toHaveLength(1);
    expect(recs[0]?.game.id).toBe("a");
  });
});

describe("calculateBacklogReport", () => {
  it("builds a full report with insights", () => {
    const report = calculateBacklogReport(
      [
        backlogGame({ id: "1", name: "Fresh", playtimeMinutes: 0 }),
        backlogGame({
          id: "2",
          name: "Forgotten",
          playtimeMinutes: 400,
          lastPlayedAt: daysAgo(200),
        }),
        backlogGame({
          id: "3",
          name: "Barely",
          playtimeMinutes: 45,
          lastPlayedAt: daysAgo(10),
        }),
        backlogGame({
          id: "4",
          name: "Deep",
          playtimeMinutes: 800,
          lastPlayedAt: daysAgo(20),
        }),
      ],
      { now: NOW },
    );

    expect(report.stats.totalLibrary).toBe(4);
    expect(report.forgotten.some((g) => g.id === "2")).toBe(true);
    expect(report.barelyPlayed.some((g) => g.id === "3")).toBe(true);
    expect(report.finishStarted.some((g) => g.id === "4")).toBe(true);
    expect(report.summary.length).toBeGreaterThan(10);
  });
});
