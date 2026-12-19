import { z } from "zod";
import { UserIdSchema, TimestampSchema, StudyModeSchema } from "./userSchema";
import { CardIdSchema, SetIdSchema } from "./contentSchema";

export const SessionIdSchema = z.string().brand("SessionId");
export const ReviewLogIdSchema = z.string().brand("ReviewLogId");

// CardState from flashcards.ts (needs to be defined or imported)
export const CardStateSchema = z.object({
  difficulty: z.number(),
  intervalDays: z.number().int().nonnegative(),
  lastReview: TimestampSchema,
});

export const LevelSchema = z.number().int().min(0).max(4); // Assuming Level is 0-4 based on typical spaced repetition

/* ───────────── Study progress ───────────── */

/**
 * Spaced-repetition state for one user on one card. PK (userId, cardId).
 * A row appears the first time the user answers the card.
 * difficulty, intervalDays and lastReview come from flashcards.ts.
 */
export const CardProgressSchema = CardStateSchema.extend({
  userId: UserIdSchema,
  cardId: CardIdSchema,
  setId: SetIdSchema, // denormalised so "my progress in this set" is one query
  /** lastReview + intervalDays. Indexed, so "what is due now" is a range scan. */
  dueAt: TimestampSchema,
  reviewCount: z.number().int().nonnegative(),
  lapseCount: z.number().int().nonnegative(), // times the answer was wrong
});

/** PK (userId, cardId). The star on a term; works before any study. */
export const StarredCardSchema = z.object({
  userId: UserIdSchema,
  cardId: CardIdSchema,
  starredAt: TimestampSchema,
});

export const StudySessionSchema = z.object({
  id: SessionIdSchema,
  userId: UserIdSchema,
  setId: SetIdSchema,
  mode: StudyModeSchema,
  startedAt: TimestampSchema,
  endedAt: TimestampSchema.optional(),
  cardsSeen: z.number().int().nonnegative(),
  correctCount: z.number().int().nonnegative(),
});

/** Append-only history of every answer, used for stats, streaks and debugging. */
export const ReviewLogSchema = z.object({
  id: ReviewLogIdSchema,
  userId: UserIdSchema,
  cardId: CardIdSchema,
  setId: SetIdSchema,
  sessionId: SessionIdSchema.optional(),
  reviewedAt: TimestampSchema,
  correct: z.boolean(),
  responseMs: z.number().int().nonnegative(),
  levelAfter: LevelSchema,
  intervalAfterDays: z.number().int().nonnegative(),
});

// Type exports
export type SessionId = z.infer<typeof SessionIdSchema>;
export type ReviewLogId = z.infer<typeof ReviewLogIdSchema>;
export type CardState = z.infer<typeof CardStateSchema>;
export type Level = z.infer<typeof LevelSchema>;
export type CardProgress = z.infer<typeof CardProgressSchema>;
export type StarredCard = z.infer<typeof StarredCardSchema>;
export type StudySession = z.infer<typeof StudySessionSchema>;
export type ReviewLog = z.infer<typeof ReviewLogSchema>;
