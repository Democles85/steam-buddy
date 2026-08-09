import { formatDistanceToNowStrict } from "date-fns";

export function formatHoursEstimate(hours: number): string {
  if (hours < 10) return `~${hours.toFixed(1)} hours`;
  return `~${Math.round(hours).toLocaleString()} hours`;
}

export function formatLastPlayed(date: Date | null): string {
  if (!date) return "Last played unknown";
  return `Last played ${formatDistanceToNowStrict(date, { addSuffix: true })}`;
}

export function healthToneEmoji(tone: "good" | "warn" | "alert" | undefined): string {
  if (tone === "good") return "🟢";
  if (tone === "warn") return "🟡";
  if (tone === "alert") return "🟠";
  return "⚪";
}
