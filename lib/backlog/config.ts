export const backlogHealthConfig = {
  /** Playtime at or below this is treated as effectively unplayed. */
  unplayedThresholdMinutes: 30,
  /** Barely-played upper bound (above unplayed threshold). */
  lowPlaytimeThresholdMinutes: 120,
  /** Last played older than this → abandoned (unless explicitly PLAYING). */
  abandonedAfterDays: 90,
  /** Last played within this → currently active. */
  activeWithinDays: 14,
  /** Forgotten section: last played older than this. */
  forgottenAfterDays: 180,
  /** Minimum library size for a meaningful health score. */
  minLibraryForScore: 5,
  /** Max games shown in each insight list. */
  insightListLimit: 8,

  /** Health score weights (must sum to ~1). */
  weights: {
    completion: 0.3,
    activity: 0.25,
    backlogControl: 0.2,
    abandoned: 0.15,
    engagement: 0.1,
  },

  categories: [
    { min: 90, max: 100, id: "under_control", label: "Under Control", tone: "good" },
    { min: 75, max: 89, id: "healthy", label: "Healthy", tone: "good" },
    { min: 50, max: 74, id: "getting_out_of_hand", label: "Getting Out of Hand", tone: "warn" },
    { min: 25, max: 49, id: "backlog_problem", label: "Backlog Problem", tone: "alert" },
    { min: 0, max: 24, id: "backlog_disaster", label: "Backlog Spiral", tone: "alert" },
  ] as const,

  dailyPlayHoursOptions: [1, 2, 5] as const,
} as const;

export type BacklogHealthConfig = typeof backlogHealthConfig;
