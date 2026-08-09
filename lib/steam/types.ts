export type SteamOwnedGame = {
  appId: number;
  name: string;
  playtimeMinutes: number;
  lastPlayedAt: Date | null;
};

export type SteamOwnedGamesResponse = {
  response?: {
    game_count?: number;
    games?: Array<{
      appid: number;
      name?: string;
      playtime_forever?: number;
      rtime_last_played?: number;
    }>;
  };
};
