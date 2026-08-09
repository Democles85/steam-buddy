import { GENRE_ALIASES } from "@/lib/recommendations/config";

import {
  BROAD_GENRE_SLUGS,
  TRAIT_LABELS,
  TRAIT_SLUG_RULES,
  TRAIT_SPECIFICITY,
  personalityConfig,
  personalityWeights,
} from "./config";
import type {
  GamingTrait,
  PersonalityGameSignal,
  PersonalityInput,
  TraitScore,
} from "./types";

const ALL_TRAITS = Object.keys(TRAIT_LABELS) as GamingTrait[];

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function expandPrefGenres(genres: string[]): Set<string> {
  const expanded = new Set<string>();
  for (const genre of genres) {
    const key = genre.toLowerCase();
    expanded.add(key);
    for (const alias of GENRE_ALIASES[key] ?? []) expanded.add(alias);
  }
  return expanded;
}

function engagementWeight(game: PersonalityGameSignal): number {
  let weight: number = personalityWeights.ownedGame;
  if (game.playtimeMinutes >= personalityConfig.meaningfulPlayMinutes) {
    weight = Math.max(weight, personalityWeights.playedGame);
    const capped = Math.min(
      game.playtimeMinutes,
      personalityConfig.playtimeSoftCapMinutes,
    );
    weight +=
      Math.sqrt(capped / personalityConfig.playtimeSoftCapMinutes) *
      personalityWeights.playtime;
  }
  if (game.status === "COMPLETED") {
    weight = Math.max(weight, personalityWeights.completedGame);
  }
  return weight;
}

/**
 * How strongly a game expresses a trait.
 * Tag hits beat broad genre-only hits; ubiquitous genres are dampened.
 */
export function traitMatchStrength(
  game: PersonalityGameSignal,
  trait: GamingTrait,
): number {
  const rules = TRAIT_SLUG_RULES[trait];
  if (rules.length === 0) return 0;

  const genres = new Set(game.genres.map((item) => item.toLowerCase()));
  const tags = new Set(game.tags.map((item) => item.toLowerCase()));

  let best = 0;
  let hadTagHit = false;

  for (const rule of rules) {
    const inTags = tags.has(rule.slug);
    const inGenres = genres.has(rule.slug);
    if (!inTags && !inGenres) continue;
    if (rule.source === "tag" && !inTags) continue;
    if (rule.source === "genre" && !inGenres) continue;

    let strength = rule.weight;
    if (inTags) {
      strength *= personalityWeights.tagMatch;
      hadTagHit = true;
    } else if (inGenres) {
      strength *= personalityWeights.genreOnlyMatch;
      if (BROAD_GENRE_SLUGS.has(rule.slug)) {
        strength *= 0.6;
      }
    }

    best = Math.max(best, strength);
  }

  if (!hadTagHit && best > 0) {
    best *= 0.8;
  }

  return best * TRAIT_SPECIFICITY[trait];
}

/** Fraction of the library that weakly matches a trait (0–1). */
export function traitPrevalence(
  games: PersonalityGameSignal[],
  trait: GamingTrait,
): number {
  if (games.length === 0) return 0;
  let hits = 0;
  for (const game of games) {
    if (traitMatchStrength(game, trait) >= personalityConfig.prevalenceMatchFloor) {
      hits += 1;
    }
  }
  return hits / games.length;
}

function prevalenceDampening(prevalence: number, penalty: number): number {
  return 1 / (1 + prevalence * penalty);
}

function normalizeMap(
  raw: Record<GamingTrait, number>,
): Record<GamingTrait, number> {
  const values = Object.values(raw);
  const max = Math.max(...values, 0.0001);
  const next = { ...raw };
  for (const trait of ALL_TRAITS) {
    next[trait] = clamp01(Math.pow(raw[trait] / max, 0.9));
  }
  return next;
}

export function calculateTraitScores(input: PersonalityInput): TraitScore[] {
  const raw = Object.fromEntries(ALL_TRAITS.map((t) => [t, 0])) as Record<
    GamingTrait,
    number
  >;

  const games = input.games;
  const owned = games.length || 1;
  const played = games.filter(
    (game) => game.playtimeMinutes >= personalityConfig.meaningfulPlayMinutes,
  );
  const completed = games.filter((game) => game.status === "COMPLETED");
  const backlog = games.filter(
    (game) => game.playtimeMinutes < personalityConfig.meaningfulPlayMinutes,
  ).length;

  const totalPlaytime = Math.max(
    1,
    played.reduce((sum, game) => sum + game.playtimeMinutes, 0),
  );

  const prevalence = Object.fromEntries(
    ALL_TRAITS.map((trait) => [trait, traitPrevalence(games, trait)]),
  ) as Record<GamingTrait, number>;

  const ownershipDamp = Object.fromEntries(
    ALL_TRAITS.map((trait) => [
      trait,
      prevalenceDampening(
        prevalence[trait],
        personalityWeights.ownershipPrevalencePenalty,
      ),
    ]),
  ) as Record<GamingTrait, number>;

  const playtimeDamp = Object.fromEntries(
    ALL_TRAITS.map((trait) => [
      trait,
      prevalenceDampening(
        prevalence[trait],
        personalityWeights.playtimePrevalencePenalty,
      ),
    ]),
  ) as Record<GamingTrait, number>;

  // Ownership / light engagement — heavily rarity-adjusted.
  for (const game of games) {
    const weight = engagementWeight(game);
    const isPlayed =
      game.playtimeMinutes >= personalityConfig.meaningfulPlayMinutes;
    for (const trait of ALL_TRAITS) {
      const match = traitMatchStrength(game, trait);
      if (match <= 0) continue;
      const damp = isPlayed ? playtimeDamp[trait] : ownershipDamp[trait];
      raw[trait] += weight * match * damp;
    }
    if (game.isMultiplayer) {
      raw.SOCIAL += weight * 0.5 * ownershipDamp.SOCIAL;
      raw.COMPETITION += weight * 0.18 * ownershipDamp.COMPETITION;
    }
  }

  // Playtime concentration — what you actually play, milder rarity dampening.
  if (played.length > 0) {
    for (const game of played) {
      const share = game.playtimeMinutes / totalPlaytime;
      for (const trait of ALL_TRAITS) {
        const match = traitMatchStrength(game, trait);
        if (match <= 0) continue;
        raw[trait] += share * match * 5.2 * playtimeDamp[trait];
      }
    }
  }

  const prefs = input.preferences;
  const prefBoost = personalityWeights.explicitPreference * 2.5;
  if (prefs.mood === "story") raw.STORY += prefBoost;
  if (prefs.mood === "relaxing") raw.CHILL += prefBoost;
  if (prefs.mood === "challenging") raw.CHALLENGE += prefBoost;
  if (prefs.mood === "addictive") {
    raw.EXPLORATION += prefBoost * 0.35;
    raw.RPG += prefBoost * 0.4;
  }
  if (prefs.multiplayer === "multi") {
    raw.SOCIAL += prefBoost;
    raw.COMPETITION += prefBoost * 0.7;
  }
  if (prefs.sessionLength === "over_120" || prefs.sessionLength === "60_120") {
    raw.LONG_SESSIONS += prefBoost;
  }
  if (prefs.sessionLength === "under_30" || prefs.sessionLength === "30_60") {
    raw.SHORT_SESSIONS += prefBoost;
  }

  const preferred = expandPrefGenres(prefs.genres);
  if (
    preferred.has("rpg") ||
    [...preferred].some((g) => (GENRE_ALIASES.rpg ?? []).includes(g))
  ) {
    raw.RPG += prefBoost;
  }
  if (preferred.has("strategy")) raw.STRATEGY += prefBoost;
  if (preferred.has("action")) raw.ACTION += prefBoost * 0.65;
  if (preferred.has("indie")) {
    raw.INDIE += prefBoost;
    raw.DISCOVERY += prefBoost * 0.7;
  }
  if (preferred.has("adventure")) {
    raw.EXPLORATION += prefBoost * 0.45;
    raw.STORY += prefBoost * 0.35;
  }
  if (preferred.has("simulation")) {
    raw.CHILL += prefBoost * 0.6;
    raw.CREATIVITY += prefBoost * 0.5;
  }

  for (const [key, weight] of Object.entries(input.learnedGenreWeights)) {
    const impact = -weight * personalityWeights.learnedPreference * 1.6;
    if (key === "rpg") raw.RPG += impact;
    if (key === "strategy") raw.STRATEGY += impact;
    if (key === "action") raw.ACTION += impact * 0.75;
    if (key === "indie") {
      raw.INDIE += impact;
      raw.DISCOVERY += impact * 0.7;
    }
    if (key === "horror") raw.CHALLENGE += impact * 0.3;
    if (key === "simulation") {
      raw.CHILL += impact * 0.5;
      raw.CREATIVITY += impact * 0.4;
    }
  }

  const saved = new Set(
    input.history
      .filter((row) => row.action === "saved")
      .map((row) => row.gameId),
  );
  const gameById = new Map(games.map((game) => [game.id, game]));
  for (const gameId of saved) {
    const game = gameById.get(gameId);
    if (!game) continue;
    for (const trait of ALL_TRAITS) {
      const match = traitMatchStrength(game, trait);
      if (match > 0) {
        raw[trait] +=
          personalityWeights.savedRecommendation * match * playtimeDamp[trait];
      }
    }
  }

  for (const event of input.feedback) {
    const game = gameById.get(event.gameId);
    if (!game) continue;
    if (event.feedbackType === "COMPLETED") {
      raw.COMPLETIONIST += personalityWeights.recommendationFeedback;
    }
    if (event.feedbackType === "TOO_DIFFICULT") {
      raw.CHALLENGE -= personalityWeights.recommendationFeedback * 0.6;
      raw.CHILL += personalityWeights.recommendationFeedback * 0.35;
    }
    if (event.feedbackType === "TOO_LONG") {
      raw.LONG_SESSIONS -= personalityWeights.recommendationFeedback * 0.7;
      raw.SHORT_SESSIONS += personalityWeights.recommendationFeedback * 0.5;
    }
    if (event.feedbackType === "GENRE_DISLIKE") {
      for (const trait of ALL_TRAITS) {
        const match = traitMatchStrength(game, trait);
        if (match > 0) {
          raw[trait] -= personalityWeights.recommendationFeedback * 0.4 * match;
        }
      }
    }
  }

  raw.COMPLETIONIST += (completed.length / owned) * 4;
  raw.COLLECTOR +=
    Math.min(1, games.length / 200) * 3 + Math.min(1, backlog / 150) * 2.5;

  const longGames = games.filter(
    (game) =>
      (game.estimatedSessionMinutes ?? 0) >= 120 ||
      game.playtimeMinutes >= 600,
  );
  const shortGames = games.filter(
    (game) =>
      (game.estimatedSessionMinutes != null &&
        game.estimatedSessionMinutes <= 45) ||
      (game.playtimeMinutes > 0 && game.playtimeMinutes < 120),
  );
  raw.LONG_SESSIONS += (longGames.length / owned) * 3;
  raw.SHORT_SESSIONS += (shortGames.length / owned) * 2.2;

  if (played.length === 0) {
    for (const trait of ALL_TRAITS) {
      raw[trait] *= 0.7;
    }
  }

  for (const trait of ALL_TRAITS) {
    raw[trait] = Math.max(0, raw[trait]);
  }

  const normalized = normalizeMap(raw);

  return ALL_TRAITS.map((trait) => ({
    trait,
    score: normalized[trait],
    percent: Math.round(normalized[trait] * 100),
    label: TRAIT_LABELS[trait],
  })).sort((a, b) => b.score - a.score);
}
