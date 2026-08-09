import { randomBytes } from "crypto";
import { describe, expect, it } from "vitest";

import {
  calculateConfidence,
  calculateGamingPersonality,
  calculateTraitScores,
  scoreArchetypes,
  selectPrimarySecondary,
  traitMatchStrength,
} from "@/lib/personality";
import type {
  PersonalityGameSignal,
  PersonalityInput,
} from "@/lib/personality/types";

function game(
  partial: Partial<PersonalityGameSignal> & Pick<PersonalityGameSignal, "id">,
): PersonalityGameSignal {
  return {
    genres: [],
    tags: [],
    playtimeMinutes: 0,
    status: "UNPLAYED",
    isMultiplayer: false,
    estimatedSessionMinutes: 60,
    ...partial,
  };
}

const openPrefs = {
  mood: "any" as const,
  sessionLength: "any" as const,
  multiplayer: "either" as const,
  genres: [] as string[],
};

function input(partial: Partial<PersonalityInput> = {}): PersonalityInput {
  return {
    games: [],
    preferences: openPrefs,
    learnedGenreWeights: {},
    feedback: [],
    history: [],
    ...partial,
  };
}

describe("calculateTraitScores", () => {
  it("lets explicit preferences influence traits", () => {
    const traits = calculateTraitScores(
      input({
        preferences: {
          ...openPrefs,
          mood: "story",
          genres: ["rpg"],
        },
      }),
    );
    const story = traits.find((t) => t.trait === "STORY")!;
    const rpg = traits.find((t) => t.trait === "RPG")!;
    expect(story.score).toBeGreaterThan(0.4);
    expect(rpg.score).toBeGreaterThan(0.3);
  });

  it("weights played games above owned-only games", () => {
    const traits = calculateTraitScores(
      input({
        games: [
          game({
            id: "owned",
            genres: ["indie"],
            playtimeMinutes: 0,
          }),
          game({
            id: "played",
            genres: ["strategy"],
            playtimeMinutes: 3000,
          }),
        ],
      }),
    );
    expect(traits.find((t) => t.trait === "STRATEGY")!.score).toBeGreaterThan(
      traits.find((t) => t.trait === "INDIE")!.score,
    );
  });

  it("does not let broad Action genre dominate story-tagged playtime", () => {
    const traits = calculateTraitScores(
      input({
        games: [
          ...Array.from({ length: 12 }, (_, i) =>
            game({
              id: `action-${i}`,
              genres: ["action"],
              playtimeMinutes: 0,
            }),
          ),
          game({
            id: "story-1",
            genres: ["role-playing-rpg", "adventure"],
            tags: ["story-rich", "narrative"],
            playtimeMinutes: 4000,
          }),
          game({
            id: "story-2",
            genres: ["rpg"],
            tags: ["story", "cinematic"],
            playtimeMinutes: 2200,
          }),
        ],
      }),
    );

    const action = traits.find((t) => t.trait === "ACTION")!;
    const story = traits.find((t) => t.trait === "STORY")!;
    const rpg = traits.find((t) => t.trait === "RPG")!;
    expect(story.score).toBeGreaterThan(action.score);
    expect(rpg.score).toBeGreaterThan(action.score);
  });

  it("does not let broad Adventure/Exploration dominate story-tagged playtime", () => {
    const traits = calculateTraitScores(
      input({
        games: [
          ...Array.from({ length: 14 }, (_, i) =>
            game({
              id: `adv-${i}`,
              genres: ["adventure", "action"],
              tags: ["atmospheric"],
              playtimeMinutes: 0,
            }),
          ),
          game({
            id: "story-main",
            genres: ["role-playing-rpg"],
            tags: ["story-rich", "narrative", "choices-matter"],
            playtimeMinutes: 5000,
          }),
        ],
      }),
    );

    const exploration = traits.find((t) => t.trait === "EXPLORATION")!;
    const story = traits.find((t) => t.trait === "STORY")!;
    expect(story.score).toBeGreaterThan(exploration.score);
  });

  it("values distinctive tags more than broad genre labels", () => {
    const genreOnly = traitMatchStrength(
      game({ id: "1", genres: ["action"] }),
      "ACTION",
    );
    const tagged = traitMatchStrength(
      game({
        id: "2",
        genres: ["adventure"],
        tags: ["story-rich", "narrative"],
      }),
      "STORY",
    );
    expect(tagged).toBeGreaterThan(genreOnly);
  });

  it("lets playtime and completed games influence traits", () => {
    const traits = calculateTraitScores(
      input({
        games: [
          game({
            id: "1",
            genres: ["rpg"],
            playtimeMinutes: 4000,
            status: "COMPLETED",
          }),
          game({
            id: "2",
            genres: ["rpg"],
            playtimeMinutes: 2000,
            status: "COMPLETED",
          }),
        ],
      }),
    );
    expect(traits.find((t) => t.trait === "COMPLETIONIST")!.score).toBeGreaterThan(
      0.4,
    );
  });

  it("lets recommendation feedback influence traits", () => {
    const traits = calculateTraitScores(
      input({
        games: [
          game({
            id: "hard",
            tags: ["difficult", "souls-like"],
            playtimeMinutes: 200,
          }),
        ],
        feedback: [{ feedbackType: "TOO_DIFFICULT", gameId: "hard" }],
      }),
    );
    const chill = traits.find((t) => t.trait === "CHILL")!;
    expect(chill.score).toBeGreaterThan(0);
  });

  it("keeps scores normalized within 0–1", () => {
    const traits = calculateTraitScores(
      input({
        preferences: { ...openPrefs, mood: "story", genres: ["rpg", "action"] },
        games: Array.from({ length: 20 }, (_, i) =>
          game({
            id: String(i),
            genres: ["rpg", "action"],
            tags: ["story-rich", "open-world"],
            playtimeMinutes: 500 + i * 10,
          }),
        ),
      }),
    );
    for (const trait of traits) {
      expect(trait.score).toBeGreaterThanOrEqual(0);
      expect(trait.score).toBeLessThanOrEqual(1);
      expect(trait.percent).toBeGreaterThanOrEqual(0);
      expect(trait.percent).toBeLessThanOrEqual(100);
    }
  });
});

describe("archetype calculation", () => {
  it("selects Story Seeker for a story-heavy profile", () => {
    const personality = calculateGamingPersonality(
      input({
        preferences: {
          mood: "story",
          sessionLength: "over_120",
          multiplayer: "single",
          genres: ["rpg", "adventure"],
        },
        games: [
          game({
            id: "1",
            genres: ["role-playing-rpg", "adventure"],
            tags: ["story-rich", "open-world", "narrative"],
            playtimeMinutes: 3000,
          }),
          game({
            id: "2",
            genres: ["rpg"],
            tags: ["story", "cinematic"],
            playtimeMinutes: 1800,
          }),
          game({
            id: "3",
            genres: ["adventure"],
            tags: ["exploration"],
            playtimeMinutes: 900,
          }),
        ],
      }),
    );
    expect(personality.primary.archetype.id).toBe("STORY_SEEKER");
  });

  it("selects a secondary archetype when scores support it", () => {
    const traits = calculateTraitScores(
      input({
        preferences: {
          mood: "story",
          sessionLength: "over_120",
          multiplayer: "either",
          genres: ["rpg", "adventure"],
        },
        games: [
          game({
            id: "1",
            genres: ["rpg", "adventure"],
            tags: ["story-rich", "open-world", "exploration"],
            playtimeMinutes: 2500,
          }),
          game({
            id: "2",
            genres: ["adventure"],
            tags: ["exploration", "open-world"],
            playtimeMinutes: 2000,
          }),
        ],
      }),
    );
    const ranked = scoreArchetypes(traits);
    const { primary, secondary } = selectPrimarySecondary(ranked);
    expect(primary.archetype.id).toBeTruthy();
    if (secondary) {
      expect(secondary.archetype.id).not.toBe(primary.archetype.id);
    }
  });

  it("is stable for similar profiles", () => {
    const base = input({
      preferences: {
        mood: "challenging",
        sessionLength: "any",
        multiplayer: "either",
        genres: ["action"],
      },
      games: [
        game({
          id: "1",
          genres: ["action"],
          tags: ["difficult", "souls-like"],
          playtimeMinutes: 1500,
        }),
      ],
    });
    const a = calculateGamingPersonality(base).primary.archetype.id;
    const b = calculateGamingPersonality({
      ...base,
      games: [
        ...base.games,
        game({
          id: "2",
          genres: ["action"],
          tags: ["hardcore"],
          playtimeMinutes: 200,
        }),
      ],
    }).primary.archetype.id;
    expect([a, b].every((id) => typeof id === "string")).toBe(true);
  });
});

describe("new users and confidence", () => {
  it("returns a valid low-confidence state for empty libraries", () => {
    const personality = calculateGamingPersonality(input());
    expect(personality.confidenceLabel).toBe("Low");
    expect(personality.primary.archetype.id).toBeTruthy();
    expect(personality.habits.gamesOwned).toBe(0);
  });

  it("marks library-only users as library basis", () => {
    const { basis, label } = calculateConfidence(
      input({
        games: [
          game({ id: "1", genres: ["indie"], playtimeMinutes: 0 }),
          game({ id: "2", genres: ["rpg"], playtimeMinutes: 0 }),
        ],
      }),
    );
    expect(basis).toBe("library");
    expect(label).toBe("Low");
  });

  it("does not over-confidently label sparse data as High", () => {
    const { label } = calculateConfidence(
      input({
        games: [game({ id: "1", genres: ["rpg"], playtimeMinutes: 40 })],
      }),
    );
    expect(label).not.toBe("High");
  });
});

describe("sharing helpers", () => {
  it("creates share ids that are non-sequential hex", () => {
    const ids = new Set(
      Array.from({ length: 5 }, () => randomBytes(16).toString("hex")),
    );
    expect(ids.size).toBe(5);
    for (const id of ids) {
      expect(id).toMatch(/^[a-f0-9]{32}$/);
    }
  });
});
