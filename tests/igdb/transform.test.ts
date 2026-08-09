import { describe, expect, it } from "vitest";

import { transformIgdbGame } from "@/lib/igdb/transform";

describe("transformIgdbGame", () => {
  it("maps IGDB payloads into internal metadata", () => {
    const metadata = transformIgdbGame({
      id: 42,
      name: "Test Game",
      summary: "A game",
      first_release_date: 1609459200,
      rating: 81.234,
      cover: { url: "//images.igdb.com/igdb/image/upload/t_thumb/abc.jpg" },
      genres: [{ id: 1, name: "Role-playing (RPG)", slug: "role-playing-rpg" }],
      themes: [{ id: 2, name: "Horror", slug: "horror" }],
      game_modes: [{ id: 3, name: "Multiplayer", slug: "multiplayer" }],
    });

    expect(metadata.igdbId).toBe(42);
    expect(metadata.coverUrl).toContain("t_cover_big_2x");
    expect(metadata.coverUrl).toContain("https:");
    expect(metadata.genres[0]?.slug).toBe("role-playing-rpg");
    expect(metadata.tags.some((tag) => tag.slug === "horror")).toBe(true);
    expect(metadata.isMultiplayer).toBe(true);
    expect(metadata.rating).toBe(81.23);
  });
});
