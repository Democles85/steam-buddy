import { describe, expect, it } from "vitest";

import { getCoverCandidates, upgradeIgdbCoverUrl } from "@/lib/games/cover";

describe("upgradeIgdbCoverUrl", () => {
  it("upsizes IGDB covers for hero quality", () => {
    expect(
      upgradeIgdbCoverUrl(
        "https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg",
        "hero",
      ),
    ).toContain("t_cover_big_2x");
  });
});

describe("getCoverCandidates", () => {
  it("prefers Steam library art over IGDB for owned games", () => {
    const candidates = getCoverCandidates(
      570,
      "https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg",
      "hero",
    );

    expect(candidates[0]).toContain("/steam/apps/570/library_600x900_2x.jpg");
    expect(candidates.every((url) => !url.includes("library_hero"))).toBe(true);
    expect(candidates.some((url) => url.includes("t_cover_big_2x"))).toBe(true);
  });

  it("still provides Steam covers when IGDB cover is missing", () => {
    const candidates = getCoverCandidates(570, null, "thumb");
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates[0]).toContain("steam/apps/570");
  });
});
