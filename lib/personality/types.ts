export type GamingTrait =
  | "STORY"
  | "EXPLORATION"
  | "COMPETITION"
  | "CHILL"
  | "CHALLENGE"
  | "STRATEGY"
  | "CREATIVITY"
  | "SOCIAL"
  | "DISCOVERY"
  | "COMPLETIONIST"
  | "RPG"
  | "ACTION"
  | "INDIE"
  | "LONG_SESSIONS"
  | "SHORT_SESSIONS"
  | "COLLECTOR";

export type GamingArchetypeId =
  | "STORY_SEEKER"
  | "COMPLETIONIST"
  | "EXPLORER"
  | "COMPETITOR"
  | "STRATEGIST"
  | "CHAOS_GAMER"
  | "COZY_GAMER"
  | "CHALLENGE_SEEKER"
  | "COLLECTOR"
  | "INDIE_DISCOVERER";

export type TraitScore = {
  trait: GamingTrait;
  score: number; // 0–1
  percent: number; // 0–100
  label: string;
};

export type ArchetypeDefinition = {
  id: GamingArchetypeId;
  name: string;
  tagline: string;
  description: string;
  defining: string;
  emoji: string;
  /** Preferred trait weights for compatibility scoring. */
  traits: Partial<Record<GamingTrait, number>>;
};

export type ArchetypeScore = {
  archetype: ArchetypeDefinition;
  score: number;
  supportingTraits: GamingTrait[];
};

export type PersonalityHabits = {
  mostPlayedGenre: string | null;
  averageSessionLabel: string;
  gamesOwned: number;
  gamesPlayed: number;
  hoursPlayed: number;
  gamesCompleted: number;
  backlog: number;
  favoriteStyle: string | null;
};

export type PersonalityDataBasis = "library" | "behavior" | "mixed";

export type GamingPersonality = {
  primary: ArchetypeScore;
  secondary: ArchetypeScore | null;
  traits: TraitScore[];
  habits: PersonalityHabits;
  confidence: number; // 0–1
  confidenceLabel: "Low" | "Medium" | "High";
  basis: PersonalityDataBasis;
  evolving: boolean;
  previousPrimaryId: GamingArchetypeId | null;
  calculatedAt: string;
};

export type PersonalityGameSignal = {
  id: string;
  genres: string[];
  tags: string[];
  playtimeMinutes: number;
  status: "UNPLAYED" | "PLAYING" | "COMPLETED" | "ABANDONED" | "NOT_INTERESTED";
  isMultiplayer: boolean | null;
  estimatedSessionMinutes: number | null;
};

export type PersonalityPreferences = {
  mood: "relaxing" | "challenging" | "story" | "addictive" | "any";
  sessionLength: "under_30" | "30_60" | "60_120" | "over_120" | "any";
  multiplayer: "single" | "multi" | "either";
  genres: string[];
};

export type PersonalityFeedbackSignal = {
  feedbackType: string;
  gameId: string;
};

export type PersonalityHistorySignal = {
  gameId: string;
  action: "shown" | "saved" | "dismissed" | "played";
};

export type PersonalityInput = {
  games: PersonalityGameSignal[];
  preferences: PersonalityPreferences;
  learnedGenreWeights: Record<string, number>;
  feedback: PersonalityFeedbackSignal[];
  history: PersonalityHistorySignal[];
  previousPrimaryId?: GamingArchetypeId | null;
  now?: Date;
};

export type PublicPersonalityCard = {
  primaryName: string;
  primaryEmoji: string;
  tagline: string;
  topTraits: Array<{ label: string; percent: number }>;
  hoursPlayed: number;
  gamesPlayed: number;
  confidenceLabel: "Low" | "Medium" | "High";
};
