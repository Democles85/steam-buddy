import type { EngineContext } from "../types";
import type { GameInput } from "@/lib/recommendations/types";
import {
  clamp01to100,
  expandPreferredKeys,
  weightedPreferenceMatch,
} from "./utils";

export function computePreferenceFit(
  game: GameInput,
  ctx: EngineContext,
): { score: number; matchedGenres: string[]; matchedTags: string[] } {
  const explicit = ctx.preferences.genres;
  let genreScore = 50;
  const matchedGenres: string[] = [];

  const fromProfile = weightedPreferenceMatch(ctx.profile.genres, game.genres);

  if (!ctx.preferences.surpriseMe && explicit.length > 0) {
    const preferred = expandPreferredKeys(explicit);
    const hits = game.genres.filter((g) => preferred.has(g.toLowerCase()));
    if (hits.length > 0) {
      genreScore = 88;
      matchedGenres.push(
        ...explicit.filter((g) =>
          hits.some((h) => expandPreferredKeys([g]).has(h.toLowerCase())),
        ),
      );
    } else {
      genreScore = 28;
    }
    // Learned profile can still demote disliked genres without wiping explicit intent.
    if (fromProfile.score < 45) {
      genreScore = clamp01to100(genreScore * 0.55 + fromProfile.score * 0.45);
    } else if (fromProfile.score > 60) {
      genreScore = clamp01to100(genreScore * 0.85 + fromProfile.score * 0.15);
    }
  } else {
    genreScore = fromProfile.score;
    matchedGenres.push(...fromProfile.matched.slice(0, 3));
  }

  const tagMatch = weightedPreferenceMatch(ctx.profile.tags, game.tags);

  let lengthScore = 50;
  if (ctx.profile.gameLength.confidence > 0.25 && game.estimatedSessionMinutes != null) {
    const pref = ctx.profile.gameLength.value;
    const minutes = game.estimatedSessionMinutes;
    const longish = minutes >= 100 ? 1 : minutes <= 45 ? -1 : 0;
    if (longish === 0) lengthScore = 55;
    else if (Math.sign(pref) === longish) lengthScore = 75;
    else lengthScore = 30;
  }

  let mpScore = 50;
  if (ctx.profile.multiplayer.confidence > 0.3 && game.isMultiplayer != null) {
    const wantsMulti = ctx.profile.multiplayer.value > 0.2;
    const wantsSingle = ctx.profile.multiplayer.value < -0.2;
    if (wantsMulti && game.isMultiplayer) mpScore = 80;
    else if (wantsSingle && !game.isMultiplayer) mpScore = 80;
    else if (wantsMulti || wantsSingle) mpScore = 25;
  }

  let score = clamp01to100(
    genreScore * 0.55 + tagMatch.score * 0.25 + lengthScore * 0.1 + mpScore * 0.1,
  );

  // Soft learned genre biases (legacy genreWeights) — one dislike should
  // demote without wiping an explicitly selected genre family.
  for (const [key, weight] of Object.entries(ctx.learned.genreWeights)) {
    if (Math.abs(weight) < 0.05) continue;
    const aliases = expandPreferredKeys([key]);
    const hit = [...game.genres, ...game.tags].some((slug) =>
      aliases.has(slug.toLowerCase()),
    );
    if (!hit) continue;
    score = clamp01to100(score + weight * 32);
  }

  return { score, matchedGenres, matchedTags: tagMatch.matched.slice(0, 3) };
}
