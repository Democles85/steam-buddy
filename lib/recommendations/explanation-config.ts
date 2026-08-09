export const explanationConfig = {
  maxReasons: 4,
  defaultVisibleReasons: 2,
  lowPlaytimeThresholdMinutes: 120,
  highRatingThreshold: 80,
  recentlyPlayedThresholdDays: 30,
  /** Minimum positive score contribution required to surface a reason. */
  minSignalWeight: 0.01,
  /** Soft confidence floor for treating an explanation as meaningful. */
  minMeaningfulConfidence: 0.25,
} as const;
