export type CoverQuality = "thumb" | "hero";

const IGDB_SIZE: Record<CoverQuality, string> = {
  thumb: "t_cover_big",
  hero: "t_cover_big_2x",
};

export function upgradeIgdbCoverUrl(
  url: string,
  quality: CoverQuality = "hero",
): string {
  if (!url.includes("images.igdb.com")) return url;
  return url.replace(/\/t_[^/]+\//, `/${IGDB_SIZE[quality]}/`);
}

export function getSteamCoverCandidates(
  steamAppId: number,
  quality: CoverQuality = "hero",
): string[] {
  const base = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}`;

  // Prefer portrait library capsules so recommendation cards stay consistent.
  if (quality === "hero") {
    return [
      `${base}/library_600x900_2x.jpg`,
      `${base}/library_600x900.jpg`,
    ];
  }

  return [
    `${base}/library_600x900.jpg`,
    `${base}/library_600x900_2x.jpg`,
    `${base}/capsule_231x87.jpg`,
    `${base}/header.jpg`,
  ];
}

export function getCoverCandidates(
  steamAppId: number,
  coverUrl?: string | null,
  quality: CoverQuality = "hero",
): string[] {
  const candidates = [...getSteamCoverCandidates(steamAppId, quality)];

  if (coverUrl) {
    const upgraded = upgradeIgdbCoverUrl(coverUrl, quality);
    candidates.push(upgraded);
    if (coverUrl !== upgraded) {
      candidates.push(coverUrl);
    }
  }

  return [...new Set(candidates)];
}
