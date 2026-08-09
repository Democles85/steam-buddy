import type {
  RecommendationExplanation,
  RecommendationReason,
} from "@/lib/recommendations/types";
import { moodLabel, sessionLengthLabel } from "./labels";
import type { RecommendationResult, UserPreferenceProfile } from "./types";
import { profileConfidence } from "./profile/build-profile";

function reason(
  type: RecommendationReason["type"],
  title: string,
  description: string,
  weight: number,
  priority: number,
): RecommendationReason {
  return { type, title, description, weight, priority };
}

/**
 * Explanations only from scored features/signals — never invented.
 */
export function buildEngineExplanation(
  result: Pick<RecommendationResult, "breakdown" | "game" | "strategy">,
  profile: UserPreferenceProfile,
): RecommendationExplanation {
  const { components, signals } = result.breakdown;
  const reasons: RecommendationReason[] = [];

  if (components.preferenceFit >= 70 && signals.matchedGenres.length > 0) {
    const labels = signals.matchedGenres.slice(0, 2);
    reasons.push(
      reason(
        "GENRE_MATCH",
        "Matches your favorite genres",
        `Strong fit with ${labels.join(" / ")}.`,
        components.preferenceFit,
        100,
      ),
    );
  }

  if (
    components.contextualFit >= 70 &&
    signals.matchedMood &&
    !signals.moodConflict
  ) {
    const mood = moodLabel(signals.matchedMood);
    reasons.push(
      reason(
        "MOOD_MATCH",
        "Fits your play style",
        mood === "story-driven"
          ? "You tend to enjoy story-driven games."
          : `You asked for something ${mood}.`,
        components.contextualFit,
        90,
      ),
    );
  }

  if (
    signals.sessionLengthMatched &&
    signals.sessionLengthPreference &&
    components.contextualFit >= 60
  ) {
    reasons.push(
      reason(
        "SESSION_LENGTH",
        "Fits your available time",
        `Works well for ${sessionLengthLabel(signals.sessionLengthPreference)}.`,
        components.contextualFit,
        85,
      ),
    );
  }

  if (signals.multiplayerMatched && signals.multiplayerPreference) {
    reasons.push(
      reason(
        "MULTIPLAYER_MATCH",
        "Matches your experience type",
        signals.multiplayerPreference === "single"
          ? "You asked for a single-player experience."
          : "You asked for a multiplayer experience.",
        components.contextualFit,
        70,
      ),
    );
  }

  if (
    (signals.backlogClass === "UNPLAYED" ||
      signals.backlogClass === "ABANDONED" ||
      signals.backlogClass === "STARTED") &&
    components.backlogFit >= 65
  ) {
    if (signals.playtimeMinutes === 0) {
      reasons.push(
        reason(
          "BACKLOG",
          "Sitting in your backlog",
          "You own this and haven't really started it.",
          components.backlogFit,
          60,
        ),
      );
    } else if (
      signals.daysSinceLastPlayed != null &&
      signals.daysSinceLastPlayed >= 60
    ) {
      reasons.push(
        reason(
          "NOT_RECENTLY_PLAYED",
          "You haven't played it recently",
          `Last touched about ${signals.daysSinceLastPlayed} days ago.`,
          components.backlogFit,
          65,
        ),
      );
    } else if (signals.playtimeMinutes < 120) {
      reasons.push(
        reason(
          "LOW_PLAYTIME",
          "You barely gave it a chance",
          `Only ${signals.playtimeMinutes} minutes played so far.`,
          components.backlogFit,
          55,
        ),
      );
    }
  }

  if (signals.rating != null && signals.rating >= 80 && components.quality >= 75) {
    reasons.push(
      reason(
        "HIGH_RATING",
        "Well-regarded title",
        `Community rating around ${Math.round(signals.rating)}.`,
        components.quality,
        40,
      ),
    );
  }

  if (signals.matchedTags.length > 0 && components.preferenceFit >= 65) {
    reasons.push(
      reason(
        "TAG_MATCH",
        "Matches themes you like",
        `Overlaps with ${signals.matchedTags.slice(0, 2).join(", ")}.`,
        components.preferenceFit * 0.6,
        50,
      ),
    );
  }

  reasons.sort((a, b) => b.priority - a.priority || b.weight - a.weight);
  const top = reasons.slice(0, 4);

  const summary =
    top.length > 0
      ? top
          .slice(0, 2)
          .map((r) => r.description.replace(/\.$/, ""))
          .join(" · ") + "."
      : "A solid match from your library for your current preferences.";

  const confidence = Math.min(
    1,
    profileConfidence(profile) * 0.6 +
      Math.min(1, top.length / 3) * 0.25 +
      (components.preferenceFit / 100) * 0.15,
  );

  return {
    reasons: top,
    summary,
    confidence: Number(confidence.toFixed(3)),
  };
}
