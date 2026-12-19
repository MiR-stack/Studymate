import { z } from "zod";

export const StudyModeSchema = z.enum([
  "flashcards",
  "learn",
  "write",
  "test",
  "match",
  "spaced",
]);

export const UserSettingsSchema = z.object({
  dailyGoalCards: z.number().int().nonnegative(),
  defaultStudyMode: StudyModeSchema,
  shuffleByDefault: z.boolean(),
  /** Which side is shown first when a card opens. */
  startWith: z.enum(["term", "definition"]),
});

export const UserIdSchema = z.string().brand("UserId");
export const TimestampSchema = z.number().int().nonnegative();

export const UserSchema = z.object({
  id: UserIdSchema,
  username: z.string().toLowerCase(), // unique, lowercase
  displayName: z.string(),
  email: z.string().email(), // unique
  avatarUrl: z.string().url().optional(),
  locale: z.string(), // BCP 47, e.g. "bn-BD"
  timeZone: z.string(), // IANA, e.g. "Asia/Dhaka"; decides where "today" starts for goals and streaks
  settings: UserSettingsSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

/** One per user. Holds what the app has learned about how this person studies. */
export const UserStudyProfileSchema = z.object({
  userId: UserIdSchema, // PK
  /** Usual time to answer correctly. Null until the first correct answer. */
  avgAnswerMs: z.number().int().nonnegative().nullable(),
  updatedAt: TimestampSchema,
});

// Type exports
export type StudyMode = z.infer<typeof StudyModeSchema>;
export type UserSettings = z.infer<typeof UserSettingsSchema>;
export type UserId = z.infer<typeof UserIdSchema>;
export type Timestamp = z.infer<typeof TimestampSchema>;
export type User = z.infer<typeof UserSchema>;
export type UserStudyProfile = z.infer<typeof UserStudyProfileSchema>;
