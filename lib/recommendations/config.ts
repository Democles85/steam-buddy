export const SCORING_WEIGHTS = {
  genreMatch: 25,
  tagMatch: 10,
  moodMatch: 22,
  /** Applied when a game clearly conflicts with the chosen mood. */
  moodConflictPenalty: 35,
  sessionLengthMatch: 18,
  multiplayerMatch: 12,
  rating: 10,
  /** Lower when mood/session prefs are set so preference signals can win. */
  unplayedBonus: 14,
  lowPlaytimeBonus: 6,
  recentlyPlayedPenalty: 20,
  recentlyRecommendedPenalty: 30,
} as const;

export const RECENTLY_PLAYED_DAYS = 7;
export const RECENTLY_RECOMMENDED_DAYS_WINDOW = 14;
export const DEFAULT_TOP_N = 5;

/**
 * Positive mood signals (IGDB/Steam-ish slugs).
 * Note: "atmospheric" is intentionally NOT relaxing — horror uses it heavily.
 */
export const MOOD_TAG_MAP: Record<string, string[]> = {
  relaxing: [
    "relaxing",
    "casual",
    "cozy",
    "chill",
    "peaceful",
    "family-friendly",
    "cute",
    "sandbox",
    "life-sim",
    "farming",
    "walking-simulator",
    "puzzle",
  ],
  challenging: [
    "difficult",
    "hardcore",
    "roguelike",
    "roguelite",
    "souls-like",
    "competitive",
    "precision-platformer",
    "permadeath",
  ],
  story: [
    "story",
    "narrative",
    "story-rich",
    "cinematic",
    "adventure",
    "visual-novel",
    "choices-matter",
  ],
  addictive: [
    "roguelike",
    "roguelite",
    "multiplayer",
    "crafting",
    "open-world",
    "rpg",
    "role-playing-rpg",
    "loot",
    "progression",
  ],
};

/** Genres/tags that should push a game away from a mood. */
export const MOOD_CONFLICT_MAP: Record<string, string[]> = {
  relaxing: [
    "horror",
    "survival-horror",
    "psychological-horror",
    "gore",
    "violent",
    "survival",
    "souls-like",
    "difficult",
    "hardcore",
    "horror-comedy",
    "jump-scare",
    "thriller",
    "war",
    "shooter",
    "battle-royale",
  ],
  challenging: ["casual", "cozy", "relaxing", "family-friendly", "cute"],
  story: ["arcade", "sports", "racing", "rhythm"],
  addictive: ["walking-simulator", "visual-novel"],
};

export const GENRE_ALIASES: Record<string, string[]> = {
  rpg: ["role-playing-rpg", "rpg", "jrpg"],
  action: ["action", "shooter", "fighting"],
  adventure: ["adventure", "point-and-click"],
  strategy: [
    "strategy",
    "real-time-strategy-rts",
    "turn-based-strategy-tbs",
    "tactical",
  ],
  simulation: ["simulator", "simulation"],
  horror: ["horror", "survival-horror", "psychological-horror"],
  racing: ["racing", "sport"],
  indie: ["indie", "indie-game"],
};
