import type { GamingTrait } from "./types";

/** Relative influence of signal families on trait scores. */
export const personalityWeights = {
  explicitPreference: 1.05,
  playedGame: 1.05,
  playtime: 1.4,
  completedGame: 1.15,
  recommendationFeedback: 0.8,
  savedRecommendation: 0.75,
  ownedGame: 0.1,
  learnedPreference: 0.55,
  tagMatch: 1.4,
  genreOnlyMatch: 0.5,
  /**
   * How hard to down-weight traits that appear across most of a library.
   * Higher = common labels (Action/Adventure) matter less unless playtime agrees.
   */
  ownershipPrevalencePenalty: 2.6,
  /** Milder penalty for playtime concentration (real hours should still count). */
  playtimePrevalencePenalty: 0.9,
} as const;

export const personalityConfig = {
  meaningfulPlayMinutes: 30,
  playtimeSoftCapMinutes: 6_000,
  mediumConfidenceGamesPlayed: 8,
  highConfidenceGamesPlayed: 25,
  highConfidenceHours: 40,
  feedbackConfidenceBoostAt: 5,
  topTraitsCount: 8,
  secondaryMinScore: 0.35,
  primarySecondaryMargin: 0.03,
  /** Minimum match strength to count a game toward trait prevalence. */
  prevalenceMatchFloor: 0.2,
} as const;

/**
 * Baseline trait distinctiveness. Keep genre-like traits near each other so
 * we don't overfit by hand every time one of them spikes.
 */
export const TRAIT_SPECIFICITY: Record<GamingTrait, number> = {
  STORY: 1.2,
  EXPLORATION: 0.85,
  COMPETITION: 1.2,
  CHILL: 1.15,
  CHALLENGE: 1.25,
  STRATEGY: 1.2,
  CREATIVITY: 1.15,
  SOCIAL: 1.05,
  DISCOVERY: 1.1,
  COMPLETIONIST: 1,
  RPG: 1.2,
  ACTION: 0.75,
  INDIE: 0.95,
  LONG_SESSIONS: 1,
  SHORT_SESSIONS: 1,
  COLLECTOR: 1,
};

/** Broad genre slugs that rarely distinguish one gamer from another. */
export const BROAD_GENRE_SLUGS = new Set([
  "action",
  "adventure",
  "indie",
  "indie-game",
]);

type TraitSlugRule = {
  slug: string;
  source: "either" | "tag" | "genre";
  weight: number;
};

/**
 * Genre/tag rules. Prefer specific tags; keep broad genres weak.
 * Exploration should need open-world/exploration tags — not just Adventure.
 */
export const TRAIT_SLUG_RULES: Record<GamingTrait, TraitSlugRule[]> = {
  STORY: [
    { slug: "story-rich", source: "tag", weight: 1.45 },
    { slug: "narrative", source: "tag", weight: 1.35 },
    { slug: "story", source: "tag", weight: 1.3 },
    { slug: "cinematic", source: "tag", weight: 1.1 },
    { slug: "choices-matter", source: "tag", weight: 1.25 },
    { slug: "adventure", source: "genre", weight: 0.2 },
  ],
  EXPLORATION: [
    { slug: "open-world", source: "tag", weight: 1.35 },
    { slug: "exploration", source: "tag", weight: 1.4 },
    { slug: "atmospheric", source: "tag", weight: 0.45 },
    { slug: "sandbox", source: "tag", weight: 0.5 },
    { slug: "adventure", source: "genre", weight: 0.22 },
  ],
  COMPETITION: [
    { slug: "competitive", source: "tag", weight: 1.5 },
    { slug: "pvp", source: "tag", weight: 1.4 },
    { slug: "esports", source: "tag", weight: 1.3 },
    { slug: "fighting", source: "either", weight: 1.1 },
    { slug: "shooter", source: "either", weight: 0.9 },
    { slug: "multiplayer", source: "tag", weight: 0.65 },
  ],
  CHILL: [
    { slug: "cozy", source: "tag", weight: 1.5 },
    { slug: "relaxing", source: "tag", weight: 1.4 },
    { slug: "casual", source: "tag", weight: 1.1 },
    { slug: "atmospheric", source: "tag", weight: 0.55 },
    { slug: "simulation", source: "genre", weight: 0.7 },
    { slug: "simulator", source: "genre", weight: 0.7 },
  ],
  CHALLENGE: [
    { slug: "souls-like", source: "tag", weight: 1.5 },
    { slug: "difficult", source: "tag", weight: 1.4 },
    { slug: "hardcore", source: "tag", weight: 1.35 },
    { slug: "roguelike", source: "tag", weight: 1.15 },
    { slug: "challenging", source: "tag", weight: 1.2 },
  ],
  STRATEGY: [
    { slug: "strategy", source: "either", weight: 1.2 },
    { slug: "real-time-strategy-rts", source: "either", weight: 1.3 },
    { slug: "turn-based-strategy-tbs", source: "either", weight: 1.3 },
    { slug: "tactical", source: "either", weight: 1.25 },
    { slug: "management", source: "tag", weight: 1.1 },
  ],
  CREATIVITY: [
    { slug: "crafting", source: "tag", weight: 1.3 },
    { slug: "building", source: "tag", weight: 1.3 },
    { slug: "creative", source: "tag", weight: 1.25 },
    { slug: "sandbox", source: "tag", weight: 0.9 },
    { slug: "simulation", source: "genre", weight: 0.65 },
    { slug: "simulator", source: "genre", weight: 0.65 },
  ],
  SOCIAL: [
    { slug: "co-op", source: "tag", weight: 1.4 },
    { slug: "coop", source: "tag", weight: 1.4 },
    { slug: "online", source: "tag", weight: 1.0 },
    { slug: "mmo", source: "either", weight: 1.3 },
    { slug: "multiplayer", source: "tag", weight: 1.05 },
  ],
  DISCOVERY: [
    { slug: "experimental", source: "tag", weight: 1.4 },
    { slug: "unique", source: "tag", weight: 1.2 },
    { slug: "indie", source: "either", weight: 0.65 },
    { slug: "indie-game", source: "either", weight: 0.65 },
  ],
  COMPLETIONIST: [],
  RPG: [
    { slug: "role-playing-rpg", source: "genre", weight: 1.25 },
    { slug: "jrpg", source: "either", weight: 1.3 },
    { slug: "rpg", source: "either", weight: 1.15 },
  ],
  ACTION: [
    { slug: "action", source: "genre", weight: 0.4 },
    { slug: "shooter", source: "either", weight: 1.05 },
    { slug: "fighting", source: "either", weight: 1.1 },
    { slug: "hack-and-slash", source: "tag", weight: 1.15 },
    { slug: "platformer", source: "either", weight: 0.85 },
  ],
  INDIE: [
    { slug: "indie", source: "either", weight: 0.95 },
    { slug: "indie-game", source: "either", weight: 0.95 },
  ],
  LONG_SESSIONS: [],
  SHORT_SESSIONS: [],
  COLLECTOR: [],
};

export const TRAIT_SLUG_MAP: Record<GamingTrait, string[]> = Object.fromEntries(
  (Object.keys(TRAIT_SLUG_RULES) as GamingTrait[]).map((trait) => [
    trait,
    TRAIT_SLUG_RULES[trait].map((rule) => rule.slug),
  ]),
) as Record<GamingTrait, string[]>;

export const TRAIT_LABELS: Record<GamingTrait, string> = {
  STORY: "Story-driven",
  EXPLORATION: "Exploration",
  COMPETITION: "Competitive",
  CHILL: "Relaxed",
  CHALLENGE: "Challenge",
  STRATEGY: "Strategy",
  CREATIVITY: "Creativity",
  SOCIAL: "Social",
  DISCOVERY: "Discovery",
  COMPLETIONIST: "Completionist",
  RPG: "RPG",
  ACTION: "Action",
  INDIE: "Indie",
  LONG_SESSIONS: "Long sessions",
  SHORT_SESSIONS: "Short sessions",
  COLLECTOR: "Collector",
};
