import { SCORING_WEIGHTS } from "./config";
import { explanationConfig } from "./explanation-config";
import { moodLabel, sessionLengthLabel } from "./engine/labels";
import type {
  RecommendationExplanation,
  RecommendationExplanationContext,
  RecommendationReason,
  RecommendationReasonType,
} from "./types";

export const FALLBACK_SUMMARY =
  "We picked this from your library because it matches several of your current preferences.";

function reason(
  type: RecommendationReasonType,
  title: string,
  description: string,
  weight: number,
  priority: number,
): RecommendationReason {
  return { type, title, description, weight, priority };
}

export function generateCandidateReasons(
  context: RecommendationExplanationContext,
): RecommendationReason[] {
  const { game, preferences, breakdown, signals } = context;
  const reasons: RecommendationReason[] = [];
  const min = explanationConfig.minSignalWeight;

  if (
    breakdown.genre > min &&
    !preferences.surpriseMe &&
    signals.matchedGenreLabels.length > 0
  ) {
    const labels = signals.matchedGenreLabels;
    const genreList =
      labels.length === 1
        ? labels[0]!
        : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
    reasons.push(
      reason(
        "GENRE_MATCH",
        "Matches your favorite genres",
        `You frequently choose ${genreList}.`,
        breakdown.genre,
        100,
      ),
    );
  }

  if (
    breakdown.mood > min &&
    signals.matchedMood &&
    preferences.mood !== "any"
  ) {
    const mood = moodLabel(signals.matchedMood);
    reasons.push(
      reason(
        "MOOD_MATCH",
        "Fits your play style",
        mood === "story-driven"
          ? "You tend to enjoy story-driven games."
          : `You said you want something ${mood}.`,
        breakdown.mood,
        90,
      ),
    );
  }

  if (
    signals.sessionLengthMatched &&
    signals.sessionLengthPreference &&
    preferences.sessionLength !== "any" &&
    game.estimatedSessionMinutes != null &&
    breakdown.sessionLength >= SCORING_WEIGHTS.sessionLengthMatch - min
  ) {
    reasons.push(
      reason(
        "SESSION_LENGTH",
        "Fits your available time",
        `You said you have around ${sessionLengthLabel(signals.sessionLengthPreference)}, and this game works well for that.`,
        breakdown.sessionLength,
        85,
      ),
    );
  }

  if (
    signals.multiplayerMatched &&
    signals.multiplayerPreference &&
    preferences.multiplayer !== "either" &&
    game.isMultiplayer !== null &&
    breakdown.multiplayer >= SCORING_WEIGHTS.multiplayerMatch - min
  ) {
    reasons.push(
      reason(
        "MULTIPLAYER_MATCH",
        "Matches your experience type",
        signals.multiplayerPreference === "single"
          ? "You asked for a single-player experience."
          : "You asked for a multiplayer experience.",
        breakdown.multiplayer,
        70,
      ),
    );
  }

  if (
    signals.daysSinceLastPlayed != null &&
    signals.daysSinceLastPlayed >= explanationConfig.recentlyPlayedThresholdDays &&
    signals.playtimeMinutes > 0
  ) {
    const days = signals.daysSinceLastPlayed;
    reasons.push(
      reason(
        "NOT_RECENTLY_PLAYED",
        "You haven't played it recently",
        `You haven't played this in ${days} day${days === 1 ? "" : "s"}.`,
        Math.min(days, 90),
        65,
      ),
    );
  }

  if (signals.playtimeMinutes === 0 && breakdown.playtime > min) {
    reasons.push(
      reason(
        "BACKLOG",
        "Sitting in your backlog",
        "You own this game and haven't started it yet.",
        breakdown.playtime,
        60,
      ),
    );
  } else if (
    signals.playtimeMinutes > 0 &&
    signals.playtimeMinutes < explanationConfig.lowPlaytimeThresholdMinutes &&
    breakdown.playtime > min
  ) {
    reasons.push(
      reason(
        "LOW_PLAYTIME",
        "You barely gave it a chance",
        `You've only played this for ${signals.playtimeMinutes} minute${
          signals.playtimeMinutes === 1 ? "" : "s"
        }.`,
        breakdown.playtime,
        55,
      ),
    );
  }

  if (
    signals.rating != null &&
    signals.rating >= explanationConfig.highRatingThreshold
  ) {
    reasons.push(
      reason(
        "HIGH_RATING",
        "Highly rated",
        "This game has a strong community rating.",
        breakdown.rating > min ? breakdown.rating : signals.rating / 10,
        50,
      ),
    );
  }

  // Tag overlap only when it isn't redundant with genre or mood reasons.
  if (
    breakdown.tag > min &&
    signals.matchedGenreLabels.length === 0 &&
    preferences.genres.length > 0 &&
    !preferences.surpriseMe
  ) {
    reasons.push(
      reason(
        "TAG_MATCH",
        "Fits your play style",
        "It aligns with themes you selected in your preferences.",
        breakdown.tag,
        40,
      ),
    );
  }

  return reasons;
}

export function dedupeReasons(
  reasons: RecommendationReason[],
): RecommendationReason[] {
  const seenTypes = new Set<RecommendationReasonType>();
  const seenTitles = new Set<string>();
  const result: RecommendationReason[] = [];

  for (const item of reasons) {
    if (seenTypes.has(item.type)) continue;
    if (seenTitles.has(item.title.toLowerCase())) continue;
    if (
      item.type === "TAG_MATCH" &&
      reasons.some((reasonItem) => reasonItem.type === "MOOD_MATCH")
    ) {
      continue;
    }
    seenTypes.add(item.type);
    seenTitles.add(item.title.toLowerCase());
    result.push(item);
  }

  return result;
}

export function prioritizeReasons(
  reasons: RecommendationReason[],
): RecommendationReason[] {
  return [...reasons].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.type.localeCompare(b.type);
  });
}

export function selectTopReasons(
  reasons: RecommendationReason[],
  max = explanationConfig.maxReasons,
): RecommendationReason[] {
  return prioritizeReasons(dedupeReasons(reasons)).slice(0, max);
}

export function buildSummary(reasons: RecommendationReason[]): string {
  if (reasons.length === 0) return FALLBACK_SUMMARY;

  const snippets = reasons.slice(0, 3).map((item) => {
    switch (item.type) {
      case "GENRE_MATCH":
        return "your genre preferences";
      case "MOOD_MATCH":
        return "the mood you chose";
      case "SESSION_LENGTH":
        return "the time you have available";
      case "MULTIPLAYER_MATCH":
        return "your single/multiplayer preference";
      case "NOT_RECENTLY_PLAYED":
        return "how long it's been since you last played it";
      case "LOW_PLAYTIME":
        return "how little you've tried it so far";
      case "BACKLOG":
        return "the fact it's still unplayed in your library";
      case "HIGH_RATING":
        return "its strong community rating";
      case "TAG_MATCH":
        return "themes that match your preferences";
      default:
        return item.title.toLowerCase();
    }
  });

  if (snippets.length === 1) {
    return `This is a strong match based on ${snippets[0]}.`;
  }
  if (snippets.length === 2) {
    return `This is a strong match for ${snippets[0]} and ${snippets[1]}.`;
  }
  return `This is a strong match for ${snippets[0]}, ${snippets[1]}, and ${snippets[2]}.`;
}

export function computeConfidence(reasons: RecommendationReason[]): number {
  if (reasons.length === 0) return 0;
  const weightScore = reasons.reduce(
    (sum, item) => sum + Math.max(item.weight, 0),
    0,
  );
  const normalized = Math.min(1, weightScore / 80 + reasons.length * 0.08);
  return Number(normalized.toFixed(3));
}

export function buildRecommendationExplanation(
  context: RecommendationExplanationContext,
): RecommendationExplanation {
  const selected = selectTopReasons(generateCandidateReasons(context));
  const confidence = computeConfidence(selected);

  if (selected.length === 0) {
    return {
      reasons: [],
      summary: FALLBACK_SUMMARY,
      confidence: 0,
    };
  }

  return {
    reasons: selected,
    summary: buildSummary(selected),
    confidence,
  };
}

/** Serialize for DB text column (backward compatible with plain strings). */
export function serializeExplanation(
  explanation: RecommendationExplanation,
  meta?: {
    strategy?: string;
    scoring?: unknown;
  },
): string {
  return JSON.stringify({
    v: 2,
    summary: explanation.summary,
    reasons: explanation.reasons,
    confidence: explanation.confidence,
    strategy: meta?.strategy,
    scoring: meta?.scoring ?? undefined,
  });
}

export function parseExplanation(raw: string): RecommendationExplanation {
  try {
    const parsed = JSON.parse(raw) as {
      v?: number;
      summary?: string;
      reasons?: RecommendationReason[];
      confidence?: number;
    };
    if (
      (parsed?.v === 1 || parsed?.v === 2) &&
      typeof parsed.summary === "string"
    ) {
      return {
        summary: parsed.summary,
        reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
        confidence:
          typeof parsed.confidence === "number" ? parsed.confidence : 0,
      };
    }
  } catch {
    // Legacy plain-text explanations.
  }

  return {
    summary: raw,
    reasons: [],
    confidence: 0,
  };
}

export function explanationSearchText(
  explanation: RecommendationExplanation,
): string {
  return [
    explanation.summary,
    ...explanation.reasons.map((item) => `${item.title} ${item.description}`),
  ]
    .join(" ")
    .toLowerCase();
}
