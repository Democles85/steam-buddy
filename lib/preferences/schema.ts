import { z } from "zod";

export const moodSchema = z.enum([
  "relaxing",
  "challenging",
  "story",
  "addictive",
  "any",
]);

export const sessionLengthSchema = z.enum([
  "under_30",
  "30_60",
  "60_120",
  "over_120",
  "any",
]);

export const multiplayerSchema = z.enum(["single", "multi", "either"]);

export const genreOptionSchema = z.enum([
  "rpg",
  "action",
  "adventure",
  "strategy",
  "simulation",
  "horror",
  "racing",
  "indie",
]);

export const questionnaireSchema = z.object({
  mood: moodSchema,
  sessionLength: sessionLengthSchema,
  multiplayer: multiplayerSchema,
  genres: z.array(genreOptionSchema).default([]),
  surpriseMe: z.boolean().default(false),
});

export type QuestionnaireInput = z.infer<typeof questionnaireSchema>;

export const GENRE_OPTIONS = [
  { value: "rpg", label: "RPG" },
  { value: "action", label: "Action" },
  { value: "adventure", label: "Adventure" },
  { value: "strategy", label: "Strategy" },
  { value: "simulation", label: "Simulation" },
  { value: "horror", label: "Horror" },
  { value: "racing", label: "Racing" },
  { value: "indie", label: "Indie" },
] as const;
