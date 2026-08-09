import type { RecommendationResult } from "./types";

/** Dev-only readable score dump. */
export function formatDebugScore(result: RecommendationResult): string {
  const { components, weights, weightedComponents, penalties, finalScore } =
    result.breakdown;
  const lines = [
    `${result.game.name}`,
    ``,
    `Final Score: ${finalScore.toFixed(1)}`,
    `Strategy: ${result.strategy}${result.exploration ? " (exploration)" : ""}`,
    ``,
    `Preference Fit:  ${components.preferenceFit.toFixed(1)} × ${weights.preferenceFit.toFixed(2)} = ${weightedComponents.preferenceFit.toFixed(2)}`,
    `Behavioral Fit:  ${components.behavioralFit.toFixed(1)} × ${weights.behavioralFit.toFixed(2)} = ${weightedComponents.behavioralFit.toFixed(2)}`,
    `Context Fit:     ${components.contextualFit.toFixed(1)} × ${weights.contextualFit.toFixed(2)} = ${weightedComponents.contextualFit.toFixed(2)}`,
    `Backlog Fit:     ${components.backlogFit.toFixed(1)} × ${weights.backlogFit.toFixed(2)} = ${weightedComponents.backlogFit.toFixed(2)}`,
    `Quality:         ${components.quality.toFixed(1)} × ${weights.quality.toFixed(2)} = ${weightedComponents.quality.toFixed(2)}`,
    `Novelty:         ${components.novelty.toFixed(1)} × ${weights.novelty.toFixed(2)} = ${weightedComponents.novelty.toFixed(2)}`,
    `Freshness:       ${components.freshness.toFixed(1)} × ${weights.freshness.toFixed(2)} = ${weightedComponents.freshness.toFixed(2)}`,
    `Feedback:        ${components.feedbackFit.toFixed(1)} × ${weights.feedbackFit.toFixed(2)} = ${weightedComponents.feedbackFit.toFixed(2)}`,
  ];

  const penaltyEntries = Object.entries(penalties);
  if (penaltyEntries.length > 0) {
    lines.push(``, `Penalties:`);
    for (const [key, value] of penaltyEntries) {
      lines.push(`  ${key}: ${value.toFixed(1)}`);
    }
  }

  lines.push(``, `Final: ${finalScore.toFixed(1)}`);
  return lines.join("\n");
}
