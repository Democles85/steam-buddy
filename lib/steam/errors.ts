export class SteamApiError extends Error {
  constructor(
    message: string,
    readonly code:
      | "PRIVATE_LIBRARY"
      | "EMPTY_LIBRARY"
      | "RATE_LIMITED"
      | "API_FAILURE"
      | "MISSING_KEY",
  ) {
    super(message);
    this.name = "SteamApiError";
  }
}

export function toUserFacingSteamError(error: unknown): string {
  if (error instanceof SteamApiError) {
    switch (error.code) {
      case "PRIVATE_LIBRARY":
        return "Your Steam library is private. Set Game details to Public in Steam privacy settings, then try again.";
      case "EMPTY_LIBRARY":
        return "No games were found in your Steam library.";
      case "RATE_LIMITED":
        return "Steam is rate-limiting requests right now. Please wait a minute and try again.";
      case "MISSING_KEY":
        return "Steam integration is not configured on this server.";
      default:
        return "Steam is unavailable right now. Please try again later.";
    }
  }
  return "Something went wrong while talking to Steam.";
}
