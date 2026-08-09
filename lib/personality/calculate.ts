import { ARCHETYPES } from "./archetypes";
import { personalityConfig } from "./config";
import { calculateTraitScores } from "./traits";
import type {
  ArchetypeScore,
  GamingArchetypeId,
  GamingPersonality,
  GamingTrait,
  PersonalityDataBasis,
  PersonalityHabits,
  PersonalityInput,
  TraitScore,
} from "./types";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function scoreArchetypes(traits: TraitScore[]): ArchetypeScore[] {
  const byTrait = new Map(traits.map((item) => [item.trait, item.score]));

  return ARCHETYPES.map((archetype) => {
    const entries = Object.entries(archetype.traits) as Array<
      [GamingTrait, number]
    >;
    let weighted = 0;
    let totalWeight = 0;
    const supporting: GamingTrait[] = [];

    for (const [trait, weight] of entries) {
      const score = byTrait.get(trait) ?? 0;
      weighted += score * weight;
      totalWeight += weight;
      if (score >= 0.45) supporting.push(trait);
    }

    const score = totalWeight > 0 ? weighted / totalWeight : 0;
    return {
      archetype,
      score,
      supportingTraits: supporting,
    };
  }).sort((a, b) => b.score - a.score);
}

export function selectPrimarySecondary(
  ranked: ArchetypeScore[],
): { primary: ArchetypeScore; secondary: ArchetypeScore | null } {
  const strongest = ranked[0]!;

  // Very flat/empty profiles → soft collector impression rather than a random tie.
  if (strongest.score < 0.08) {
    const collector =
      ranked.find((item) => item.archetype.id === "COLLECTOR") ?? strongest;
    return { primary: collector, secondary: null };
  }

  const primary = strongest;
  const candidate = ranked.find(
    (item) =>
      item.archetype.id !== primary.archetype.id &&
      item.score >= personalityConfig.secondaryMinScore,
  );

  if (!candidate) return { primary, secondary: null };
  return { primary, secondary: candidate };
}

export function calculateConfidence(input: PersonalityInput): {
  confidence: number;
  label: "Low" | "Medium" | "High";
  basis: PersonalityDataBasis;
} {
  const played = input.games.filter(
    (game) => game.playtimeMinutes >= personalityConfig.meaningfulPlayMinutes,
  );
  const hours =
    input.games.reduce((sum, game) => sum + game.playtimeMinutes, 0) / 60;
  const feedbackCount = input.feedback.length;
  const hasPrefs =
    input.preferences.mood !== "any" ||
    input.preferences.sessionLength !== "any" ||
    input.preferences.multiplayer !== "either" ||
    input.preferences.genres.length > 0;

  let confidence = 0.12;
  if (input.games.length > 0) confidence += 0.18;
  if (input.games.length >= 40) confidence += 0.08;
  if (played.length > 0) confidence += 0.2;
  if (played.length >= personalityConfig.mediumConfidenceGamesPlayed) {
    confidence += 0.15;
  }
  if (played.length >= personalityConfig.highConfidenceGamesPlayed) {
    confidence += 0.12;
  }
  if (hours >= personalityConfig.highConfidenceHours) confidence += 0.1;
  if (hasPrefs) confidence += 0.08;
  if (feedbackCount >= personalityConfig.feedbackConfidenceBoostAt) {
    confidence += 0.1;
  } else if (feedbackCount > 0) {
    confidence += 0.04;
  }

  confidence = clamp01(confidence);

  let label: "Low" | "Medium" | "High" = "Low";
  if (confidence >= 0.7) label = "High";
  else if (confidence >= 0.4) label = "Medium";

  let basis: PersonalityDataBasis = "library";
  if (played.length === 0 && feedbackCount === 0) basis = "library";
  else if (played.length > 0 && feedbackCount + (hasPrefs ? 1 : 0) > 0) {
    basis = "mixed";
  } else if (played.length > 0) basis = "behavior";
  else basis = "library";

  return { confidence, label, basis };
}

export function calculateHabits(
  input: PersonalityInput,
  traits: TraitScore[],
): PersonalityHabits {
  const games = input.games;
  const played = games.filter(
    (game) => game.playtimeMinutes >= personalityConfig.meaningfulPlayMinutes,
  );
  const completed = games.filter((game) => game.status === "COMPLETED").length;
  const backlog = games.filter(
    (game) => game.playtimeMinutes < personalityConfig.meaningfulPlayMinutes,
  ).length;
  const hoursPlayed = Math.round(
    games.reduce((sum, game) => sum + game.playtimeMinutes, 0) / 60,
  );

  const genrePlaytime = new Map<string, number>();
  for (const game of played) {
    for (const genre of game.genres) {
      genrePlaytime.set(
        genre,
        (genrePlaytime.get(genre) ?? 0) + game.playtimeMinutes,
      );
    }
  }
  let mostPlayedGenre: string | null = null;
  let mostMinutes = 0;
  for (const [genre, minutes] of genrePlaytime) {
    if (minutes > mostMinutes) {
      mostMinutes = minutes;
      mostPlayedGenre = genre;
    }
  }

  const sessionGames = played.filter(
    (game) => game.estimatedSessionMinutes != null,
  );
  let averageSessionLabel = "Not enough data";
  if (sessionGames.length > 0) {
    const avg =
      sessionGames.reduce(
        (sum, game) => sum + (game.estimatedSessionMinutes ?? 0),
        0,
      ) / sessionGames.length;
    const hours = Math.floor(avg / 60);
    const mins = Math.round(avg % 60);
    averageSessionLabel =
      hours > 0 ? `${hours}h ${mins}m` : `${Math.max(1, mins)}m`;
  } else if (input.preferences.sessionLength !== "any") {
    const map: Record<string, string> = {
      under_30: "Under 30m",
      "30_60": "30–60m",
      "60_120": "1–2h",
      over_120: "2h+",
    };
    averageSessionLabel = map[input.preferences.sessionLength] ?? averageSessionLabel;
  }

  const top = traits[0];
  const second = traits[1];
  const favoriteStyle =
    top && second
      ? `${top.label} · ${second.label}`
      : top?.label ?? null;

  return {
    mostPlayedGenre,
    averageSessionLabel,
    gamesOwned: games.length,
    gamesPlayed: played.length,
    hoursPlayed,
    gamesCompleted: completed,
    backlog,
    favoriteStyle,
  };
}

export function calculateGamingPersonality(
  input: PersonalityInput,
): GamingPersonality {
  const traits = calculateTraitScores(input);
  const ranked = scoreArchetypes(traits);
  const { primary, secondary } = selectPrimarySecondary(ranked);
  const { confidence, label, basis } = calculateConfidence(input);
  const habits = calculateHabits(input, traits);
  const previous = input.previousPrimaryId ?? null;

  return {
    primary,
    secondary,
    traits: traits.slice(0, personalityConfig.topTraitsCount),
    habits,
    confidence,
    confidenceLabel: label,
    basis,
    evolving: Boolean(previous && previous !== primary.archetype.id),
    previousPrimaryId: previous,
    calculatedAt: (input.now ?? new Date()).toISOString(),
  };
}

export function toPublicCard(
  personality: GamingPersonality,
): import("./types").PublicPersonalityCard {
  return {
    primaryName: personality.primary.archetype.name,
    primaryEmoji: personality.primary.archetype.emoji,
    tagline: personality.primary.archetype.tagline,
    topTraits: personality.traits.slice(0, 3).map((trait) => ({
      label: trait.label,
      percent: trait.percent,
    })),
    hoursPlayed: personality.habits.hoursPlayed,
    gamesPlayed: personality.habits.gamesPlayed,
    confidenceLabel: personality.confidenceLabel,
  };
}

export type { GamingArchetypeId };
