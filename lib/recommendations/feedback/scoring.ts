import { GENRE_ALIASES } from "../config";
import { LEARNED_SCORE_SCALE, feedbackConfig } from "./config";
import { isTemporarilyExcluded } from "./learning";
import type { LearnedPreferences } from "./types";

type ScorableGame = {
  id: string;
  genres: string[];
  tags: string[];
  estimatedSessionMinutes: number | null;
};

function matchedLearnedGenreKeys(
  game: ScorableGame,
  learned: LearnedPreferences,
): string[] {
  const matched = new Set<string>();

  for (const [key, weight] of Object.entries(learned.genreWeights)) {
    if (!weight) continue;
    const aliases = new Set([key, ...(GENRE_ALIASES[key] ?? [])]);
    const hits = [...game.genres, ...game.tags].some((slug) =>
      aliases.has(slug.toLowerCase()),
    );
    if (hits) matched.add(key);
  }

  return [...matched];
}

/**
 * Soft score adjustment from learned feedback. Never invents hard exclusions.
 */
export function computeLearnedScoreAdjustment(
  game: ScorableGame,
  learned: LearnedPreferences | undefined,
  now: Date = new Date(),
): number {
  if (!learned) return 0;

  let adjustment = 0;

  const genreKeys = matchedLearnedGenreKeys(game, learned);
  let genreAdjustment = 0;
  for (const key of genreKeys) {
    genreAdjustment += (learned.genreWeights[key] ?? 0) * LEARNED_SCORE_SCALE.genre;
  }
  // One rejection must not wipe an entire genre family in one score step.
  genreAdjustment = Math.max(
    -LEARNED_SCORE_SCALE.genre,
    Math.min(LEARNED_SCORE_SCALE.genre, genreAdjustment),
  );
  adjustment += genreAdjustment;

  if (learned.difficultyPreference !== 0) {
    const difficultTags = new Set<string>(feedbackConfig.difficultTags);
    const difficult = game.tags.some((tag) =>
      difficultTags.has(tag.toLowerCase()),
    );
    if (difficult) {
      adjustment +=
        learned.difficultyPreference * LEARNED_SCORE_SCALE.difficulty;
    }
  }

  if (
    learned.sessionLengthBias !== 0 &&
    game.estimatedSessionMinutes != null &&
    game.estimatedSessionMinutes >= feedbackConfig.longSessionMinutes
  ) {
    const overshoot =
      game.estimatedSessionMinutes / feedbackConfig.longSessionMinutes;
    adjustment +=
      learned.sessionLengthBias *
      LEARNED_SCORE_SCALE.sessionLength *
      Math.min(overshoot, 2);
  }

  const gameSignal = learned.gameSignals[game.id];
  if (gameSignal && !isTemporarilyExcluded(learned, game.id, now)) {
    adjustment += gameSignal.weight * LEARNED_SCORE_SCALE.game;
  }

  return adjustment;
}
