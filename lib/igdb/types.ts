export type IgdbGameRaw = {
  id: number;
  name?: string;
  summary?: string;
  first_release_date?: number;
  rating?: number;
  cover?: { url?: string };
  genres?: Array<{ id: number; name: string; slug?: string }>;
  themes?: Array<{ id: number; name: string; slug?: string }>;
  keywords?: Array<{ id: number; name: string; slug?: string }>;
  game_modes?: Array<{ id: number; name: string; slug?: string }>;
  external_games?: Array<{ uid?: string; category?: number }>;
};

export type GameMetadata = {
  igdbId: number;
  name: string;
  description: string | null;
  coverUrl: string | null;
  releaseDate: Date | null;
  rating: number | null;
  genres: Array<{ slug: string; name: string }>;
  tags: Array<{ slug: string; name: string }>;
  isMultiplayer: boolean | null;
  estimatedSessionMinutes: number | null;
};
