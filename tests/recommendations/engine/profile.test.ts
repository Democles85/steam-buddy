import { describe, expect, it } from "vitest";

import {
  applyEvidenceList,
  buildPreferenceProfile,
  emptyPreferenceProfile,
  evidenceFromExplicitPreferences,
  evidenceFromFeedback,
  mergeEvidenceIntoValue,
} from "@/lib/recommendations/engine";
import { emptyLearnedPreferences } from "@/lib/recommendations/feedback/types";
import type { GameInput, UserPreferences } from "@/lib/recommendations/types";

const basePrefs: UserPreferences = {
  mood: "any",
  sessionLength: "any",
  multiplayer: "either",
  genres: ["rpg"],
  surpriseMe: false,
};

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

describe("preference evidence merge", () => {
  it("bounds values and confidence", () => {
    let value = { value: 0, confidence: 0 };
    for (let i = 0; i < 12; i++) {
      value = mergeEvidenceIntoValue(value, {
        dimension: "genre",
        key: "rpg",
        signal: 1,
        confidence: 1,
        source: "RECOMMENDATION_FEEDBACK",
        timestamp: new Date(2026, 0, i + 1),
      }, i);
    }
    expect(value.value).toBeLessThanOrEqual(1);
    expect(value.value).toBeGreaterThanOrEqual(-1);
    expect(value.confidence).toBeLessThanOrEqual(1);
    expect(value.confidence).toBeGreaterThan(0);
  });

  it("gives explicit preferences high confidence floor", () => {
    const evidence = evidenceFromExplicitPreferences(basePrefs);
    const profile = applyEvidenceList(emptyPreferenceProfile(), evidence);
    const rpg = profile.genres.rpg ?? profile.genres["role-playing-rpg"];
    expect(rpg?.confidence).toBeGreaterThanOrEqual(0.55);
    expect((rpg?.value ?? 0) > 0).toBe(true);
  });

  it("keeps explicit genres prioritized over weak library noise", () => {
    const profile = buildPreferenceProfile({
      preferences: basePrefs,
      games: [
        game({
          id: "1",
          name: "Racing Main",
          genres: ["racing"],
          playtimeMinutes: 5000,
        }),
      ],
      learned: emptyLearnedPreferences(),
    });
    const rpg = Object.entries(profile.genres).find(
      ([k, v]) => k.includes("rpg") || (v.value > 0.3 && k === "rpg"),
    );
    expect(rpg?.[1].value ?? 0).toBeGreaterThan(0);
  });
});

describe("feedback evidence", () => {
  it("emits temporary-safe evidence for genre dislike", () => {
    const evidence = evidenceFromFeedback("GENRE_DISLIKE", {
      id: "g",
      genres: ["horror"],
      tags: [],
      estimatedSessionMinutes: 60,
    });
    expect(evidence[0]?.signal).toBeLessThan(0);
    expect(evidence[0]?.key).toBe("horror");
  });

  it("does not emit profile evidence for not-in-mood", () => {
    expect(
      evidenceFromFeedback("NOT_IN_MOOD", {
        id: "g",
        genres: ["rpg"],
        tags: [],
        estimatedSessionMinutes: 40,
      }),
    ).toEqual([]);
  });
});
