import { z } from "zod";
import { VisibilitySchema } from "./contentSchema";

const optionalUrl = z.string().url().optional();

export const CardSideInputSchema = z.union([
  z.string().min(1),
  z.object({
    text: z.string().min(1),
    imageUrl: optionalUrl,
    audioUrl: optionalUrl,
  }),
]);

export const CardInputSchema = z.object({
  id: z.string().optional(),
  term: CardSideInputSchema,
  definition: CardSideInputSchema,
  hint: z.string().optional(),
  notes: z.string().optional(),
  position: z.number().int().nonnegative().optional(),
});

export const CreateSetSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  termLanguage: z.string().optional(),
  definitionLanguage: z.string().optional(),
  visibility: VisibilitySchema.optional(),
  editableBy: z.enum(["owner", "password"]).optional(),
  tags: z.array(z.string()).optional(),
  coverImageUrl: optionalUrl,
  cards: z.array(CardInputSchema).optional(),
});

export const UpdateSetSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  termLanguage: z.string().nullable().optional(),
  definitionLanguage: z.string().nullable().optional(),
  visibility: VisibilitySchema.optional(),
  editableBy: z.enum(["owner", "password"]).optional(),
  tags: z.array(z.string()).optional(),
  coverImageUrl: z.string().url().nullable().optional(),
  cards: z.array(CardInputSchema).optional(),
  replaceCards: z.boolean().optional(),
});

export const ImportSetSchema = z.object({
  title: z.string().min(1).optional(),
  format: z.enum(["csv", "text"]).optional(),
  content: z.string().min(1),
  description: z.string().optional(),
});

export const CreateCardSchema = z.object({
  term: CardSideInputSchema,
  definition: CardSideInputSchema,
  hint: z.string().optional(),
  notes: z.string().optional(),
  position: z.number().int().nonnegative().optional(),
});

export const UpdateCardSchema = z.object({
  term: CardSideInputSchema.optional(),
  definition: CardSideInputSchema.optional(),
  hint: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  position: z.number().int().nonnegative().optional(),
  starred: z.boolean().optional(),
});

export const CreateFolderSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const UpdateFolderSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
});

export const AddFolderSetSchema = z.object({
  setId: z.string().min(1),
});

export const LearnAnswerSchema = z.object({
  cardId: z.string().min(1),
  correct: z.boolean(),
  responseMs: z.number().int().nonnegative().optional(),
  sessionId: z.string().optional(),
});

export const StudyAnswerItemSchema = z.object({
  cardId: z.string().min(1),
  correct: z.boolean(),
  responseMs: z.number().int().nonnegative().optional(),
});

export const SubmitAnswersSchema = z.object({
  setId: z.string().min(1),
  sessionId: z.string().optional(),
  answers: z.array(StudyAnswerItemSchema).min(1),
});

export const TestAnswerSchema = z.object({
  cardId: z.string().min(1),
  given: z.string(),
  promptSide: z.enum(["term", "definition"]).optional(),
});

export const SubmitTestSchema = z.object({
  answers: z.array(TestAnswerSchema).min(1),
  sessionId: z.string().optional(),
});

export const MatchScoreSchema = z.object({
  timeSeconds: z.number().positive(),
  cardsMatched: z.number().int().nonnegative().optional(),
});

export const UpdateUserSettingsSchema = z.object({
  dailyGoalCards: z.number().int().min(1).max(1000).optional(),
  defaultStudyMode: z
    .enum(["flashcards", "learn", "write", "test", "match", "spaced"])
    .optional(),
  shuffleByDefault: z.boolean().optional(),
  startWith: z.enum(["term", "definition"]).optional(),
});
