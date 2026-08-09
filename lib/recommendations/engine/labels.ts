import type { Mood, SessionLength } from "@/lib/recommendations/types";

export function sessionLengthLabel(pref: SessionLength): string {
  switch (pref) {
    case "under_30":
      return "under 30 minutes";
    case "30_60":
      return "30–60 minutes";
    case "60_120":
      return "1–2 hours";
    case "over_120":
      return "2+ hours";
    default:
      return "no preference";
  }
}

export function moodLabel(mood: Mood): string {
  switch (mood) {
    case "relaxing":
      return "relaxing";
    case "challenging":
      return "challenging";
    case "story":
      return "story-driven";
    case "addictive":
      return "addictive";
    default:
      return "flexible";
  }
}
