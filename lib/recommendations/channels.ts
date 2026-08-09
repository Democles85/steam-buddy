/** Distinct recommendation surfaces that must not overwrite each other. */
export const RECOMMENDATION_SOURCES = ["questionnaire", "backlog"] as const;

export type RecommendationSource = (typeof RECOMMENDATION_SOURCES)[number];

/** Minutes of new playtime that invalidate a sticky backlog pick. */
export const BACKLOG_PICK_PLAYTIME_INVALIDATE_MINUTES = 15;

export type BacklogPickSnapshot = {
  playtimeMinutes: number;
};

export type StickyBacklogPickInput = {
  createdAt: Date;
  action: "shown" | "saved" | "dismissed" | "played";
  playtimeAtShow: number | null;
  game: {
    id: string;
    status?: string;
    playtimeMinutes: number;
    lastPlayedAt: Date | null;
    inBacklog: boolean;
  } | null;
  hardExcluded: boolean;
  now?: Date;
};

export type StickyBacklogPickVerdict =
  | { valid: true }
  | { valid: false; reason: string };

/**
 * Decide whether a previously shown backlog pick should stay sticky.
 * Refresh/page load alone must NOT invalidate.
 */
export function evaluateStickyBacklogPick(
  input: StickyBacklogPickInput,
): StickyBacklogPickVerdict {
  if (!input.game) {
    return { valid: false, reason: "game_missing" };
  }
  if (input.action === "dismissed") {
    return { valid: false, reason: "dismissed" };
  }
  if (
    input.game.status === "COMPLETED" ||
    input.game.status === "NOT_INTERESTED"
  ) {
    return { valid: false, reason: "status_excluded" };
  }
  if (input.hardExcluded) {
    return { valid: false, reason: "learned_excluded" };
  }
  if (!input.game.inBacklog) {
    return { valid: false, reason: "not_in_backlog" };
  }

  const now = input.now ?? new Date();
  if (
    input.game.lastPlayedAt &&
    input.game.lastPlayedAt.getTime() > input.createdAt.getTime() &&
    input.game.lastPlayedAt.getTime() <= now.getTime()
  ) {
    return { valid: false, reason: "played_since_shown" };
  }

  if (
    input.playtimeAtShow != null &&
    input.game.playtimeMinutes >=
      input.playtimeAtShow + BACKLOG_PICK_PLAYTIME_INVALIDATE_MINUTES
  ) {
    return { valid: false, reason: "playtime_increased" };
  }

  return { valid: true };
}

export function extractPlaytimeAtShow(explanationRaw: string): number | null {
  try {
    const parsed = JSON.parse(explanationRaw) as {
      scoring?: { playtimeAtShow?: unknown };
    };
    const value = parsed.scoring?.playtimeAtShow;
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}
