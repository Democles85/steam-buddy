import type { UserGameStatus } from "@/lib/recommendations/types";

export type BacklogClass =
  | "UNPLAYED"
  | "STARTED"
  | "PLAYING"
  | "ABANDONED"
  | "COMPLETED"
  | "NOT_INTERESTED";

export type BacklogGameInput = {
  id: string;
  name: string;
  genres: string[];
  tags: string[];
  rating: number | null;
  playtimeMinutes: number;
  lastPlayedAt: Date | null;
  /** When the game was first tracked in Steam Buddy (import), if known. */
  addedAt: Date | null;
  releaseDate: Date | null;
  isMultiplayer: boolean | null;
  estimatedSessionMinutes: number | null;
  coverUrl: string | null;
  steamAppId: number;
  status: UserGameStatus;
};

export type ClassifiedBacklogGame = BacklogGameInput & {
  classification: BacklogClass;
  /** In actionable backlog (not completed / not interested). */
  inBacklog: boolean;
};

export type BacklogAgeBucketId =
  | "under_3_months"
  | "months_3_to_12"
  | "years_1_to_3"
  | "years_3_plus"
  | "unknown";

export type BacklogAgeBucket = {
  id: BacklogAgeBucketId;
  label: string;
  count: number;
};

export type BacklogBreakdownSlice = {
  id: BacklogClass | "STARTED_ACTIVE";
  label: string;
  count: number;
  percentage: number;
};

export type TimeEstimate = {
  /** Sum of known session-length metadata for backlog games (hours). */
  sessionHoursKnown: number | null;
  gamesWithEstimate: number;
  gamesWithoutEstimate: number;
  /** Coverage of actionable backlog with session metadata. */
  coveragePercentage: number;
  methodology: "session_metadata" | "unavailable";
  note: string;
  dailyEquivalents: Array<{
    hoursPerDay: number;
    days: number | null;
    years: number | null;
  }>;
};

export type BacklogHealthCategory = {
  id: string;
  label: string;
  tone: "good" | "warn" | "alert";
  min: number;
  max: number;
};

export type BacklogHealthScore = {
  score: number | null;
  category: BacklogHealthCategory | null;
  factors: {
    completion: number;
    activity: number;
    backlogControl: number;
    abandoned: number;
    engagement: number;
  };
  insufficientData: boolean;
};

export type BacklogStatistics = {
  totalLibrary: number;
  unplayed: number;
  started: number;
  playing: number;
  abandoned: number;
  completed: number;
  notInterested: number;
  /** Actionable backlog: unplayed + started + playing + abandoned. */
  backlogSize: number;
  unplayedPercentage: number;
  completedPercentage: number;
  abandonedPercentage: number;
  backlogRatio: number;
  activeCount: number;
};

export type BacklogInsightGame = {
  id: string;
  name: string;
  coverUrl: string | null;
  steamAppId: number;
  playtimeMinutes: number;
  lastPlayedAt: Date | null;
  classification: BacklogClass;
  genres: string[];
};

export type BacklogReport = {
  stats: BacklogStatistics;
  health: BacklogHealthScore;
  summary: string;
  breakdown: BacklogBreakdownSlice[];
  age: {
    source: "added_to_app" | "unavailable";
    buckets: BacklogAgeBucket[];
  };
  timeEstimate: TimeEstimate;
  forgotten: BacklogInsightGame[];
  barelyPlayed: BacklogInsightGame[];
  finishStarted: BacklogInsightGame[];
  classified: ClassifiedBacklogGame[];
};
