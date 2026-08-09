import { z } from "zod";

export const recommendationFeedbackTypeSchema = z.enum([
  "ALREADY_PLAYED",
  "COMPLETED",
  "NOT_INTERESTED",
  "GENRE_DISLIKE",
  "TOO_LONG",
  "TOO_DIFFICULT",
  "NOT_IN_MOOD",
  "TRIED_BEFORE",
  "OTHER",
  "LIKED",
  "PLAYED",
  "SAVED",
]);

export const submitFeedbackSchema = z.object({
  recommendationId: z.string().uuid(),
  feedbackType: recommendationFeedbackTypeSchema,
  note: z.string().trim().max(500).optional(),
  /** Client session exclusions so the same games never loop in one session. */
  excludeGameIds: z.array(z.string().uuid()).max(200).default([]),
});

export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>;
