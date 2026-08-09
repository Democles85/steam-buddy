import { describe, expect, it } from "vitest";

import { buildPreferenceMeters } from "@/lib/recommendations/feedback/meters";
import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";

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

const emptyPrefs: UserPreferences = {
  mood: "any",
  sessionLength: "any",
  multiplayer: "either",
  genres: [],
  surpriseMe: false,
};

describe("buildPreferenceMeters", () => {
  it("fills genre meters when a game is marked completed", () => {
    const meters = buildPreferenceMeters({
      preferences: emptyPrefs,
      learned: emptyLearnedPreferences(),
      games: [
        game({
          id: "1",
          name: "Divinity",
          genres: ["role-playing-rpg", "strategy"],
          status: "COMPLETED",
          playtimeMinutes: 0,
        }),
      ],
    });

    const rpg = meters.preferences.find((p) => p.key === "rpg");
    const strategy = meters.preferences.find((p) => p.key === "strategy");
    expect(rpg?.percent).not.toBeNull();
    expect(rpg!.percent!).toBeGreaterThan(50);
    expect(strategy?.percent).not.toBeNull();
    expect(meters.hasAnySignals).toBe(true);
  });

  it("fills meters from questionnaire genres alone", () => {
    const meters = buildPreferenceMeters({
      preferences: { ...emptyPrefs, genres: ["horror"] },
      learned: emptyLearnedPreferences(),
      games: [],
    });
    const horror = meters.preferences.find((p) => p.key === "horror");
    expect(horror?.percent).not.toBeNull();
    expect(horror!.percent!).toBeGreaterThan(60);
  });

  it("fills play-style meters from mood and session prefs", () => {
    const meters = buildPreferenceMeters({
      preferences: {
        ...emptyPrefs,
        mood: "challenging",
        sessionLength: "over_120",
        multiplayer: "single",
      },
      learned: emptyLearnedPreferences(),
      games: [],
    });
    expect(meters.difficultyPercent).not.toBeNull();
    expect(meters.difficultyPercent!).toBeGreaterThan(50);
    expect(meters.sessionLengthPercent).not.toBeNull();
    expect(meters.sessionLengthPercent!).toBeGreaterThan(50);
    expect(meters.multiplayerPercent).not.toBeNull();
    expect(meters.multiplayerPercent!).toBeLessThan(50);
  });

  it("fills meters from saved recommendation acceptances", () => {
    const meters = buildPreferenceMeters({
      preferences: emptyPrefs,
      learned: emptyLearnedPreferences(),
      games: [],
      acceptedGames: [
        game({
          id: "s1",
          name: "Stardew",
          genres: ["simulator", "rpg"],
          tags: ["cozy"],
        }),
      ],
    });
    const simulation = meters.preferences.find((p) => p.key === "simulation");
    const rpg = meters.preferences.find((p) => p.key === "rpg");
    expect(simulation?.percent ?? rpg?.percent).not.toBeNull();
    expect(meters.hasAnySignals).toBe(true);
  });

  it("does not treat bare ownership as a filled meter", () => {
    const meters = buildPreferenceMeters({
      preferences: emptyPrefs,
      learned: emptyLearnedPreferences(),
      games: [
        game({
          id: "1",
          name: "Shelfware",
          genres: ["racing"],
          status: "UNPLAYED",
          playtimeMinutes: 0,
        }),
      ],
    });
    const racing = meters.preferences.find((p) => p.key === "racing");
    expect(racing?.percent).toBeNull();
  });
});
