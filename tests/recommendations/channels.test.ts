import { describe, expect, it } from "vitest";

import {
  BACKLOG_PICK_PLAYTIME_INVALIDATE_MINUTES,
  evaluateStickyBacklogPick,
  extractPlaytimeAtShow,
} from "@/lib/recommendations/channels";

const shownAt = new Date("2026-08-01T12:00:00Z");

function baseGame(
  overrides: Partial<{
    status: string;
    playtimeMinutes: number;
    lastPlayedAt: Date | null;
    inBacklog: boolean;
  }> = {},
) {
  return {
    id: "g1",
    status: "UNPLAYED",
    playtimeMinutes: 0,
    lastPlayedAt: null,
    inBacklog: true,
    ...overrides,
  };
}

describe("evaluateStickyBacklogPick", () => {
  it("stays valid across refreshes with no library change", () => {
    const verdict = evaluateStickyBacklogPick({
      createdAt: shownAt,
      action: "shown",
      playtimeAtShow: 0,
      hardExcluded: false,
      game: baseGame(),
      now: new Date("2026-08-09T12:00:00Z"),
    });
    expect(verdict).toEqual({ valid: true });
  });

  it("invalidates when the game was played after it was shown", () => {
    const verdict = evaluateStickyBacklogPick({
      createdAt: shownAt,
      action: "shown",
      playtimeAtShow: 0,
      hardExcluded: false,
      game: baseGame({
        lastPlayedAt: new Date("2026-08-05T12:00:00Z"),
        playtimeMinutes: 40,
      }),
    });
    expect(verdict.valid).toBe(false);
    if (!verdict.valid) expect(verdict.reason).toBe("played_since_shown");
  });

  it("invalidates after enough new playtime", () => {
    const verdict = evaluateStickyBacklogPick({
      createdAt: shownAt,
      action: "shown",
      playtimeAtShow: 10,
      hardExcluded: false,
      game: baseGame({
        playtimeMinutes: 10 + BACKLOG_PICK_PLAYTIME_INVALIDATE_MINUTES,
      }),
    });
    expect(verdict.valid).toBe(false);
    if (!verdict.valid) expect(verdict.reason).toBe("playtime_increased");
  });

  it("invalidates completed and not-interested games", () => {
    expect(
      evaluateStickyBacklogPick({
        createdAt: shownAt,
        action: "shown",
        playtimeAtShow: 0,
        hardExcluded: false,
        game: baseGame({ status: "COMPLETED", inBacklog: false }),
      }).valid,
    ).toBe(false);

    expect(
      evaluateStickyBacklogPick({
        createdAt: shownAt,
        action: "shown",
        playtimeAtShow: 0,
        hardExcluded: false,
        game: baseGame({ status: "NOT_INTERESTED", inBacklog: false }),
      }).valid,
    ).toBe(false);
  });

  it("invalidates dismissed history rows", () => {
    const verdict = evaluateStickyBacklogPick({
      createdAt: shownAt,
      action: "dismissed",
      playtimeAtShow: 0,
      hardExcluded: false,
      game: baseGame(),
    });
    expect(verdict.valid).toBe(false);
  });
});

describe("extractPlaytimeAtShow", () => {
  it("reads playtime snapshot from explanation JSON", () => {
    expect(
      extractPlaytimeAtShow(
        JSON.stringify({
          v: 2,
          summary: "x",
          reasons: [],
          confidence: 1,
          scoring: { playtimeAtShow: 42 },
        }),
      ),
    ).toBe(42);
  });
});
