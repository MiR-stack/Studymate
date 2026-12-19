import { z } from "zod";
import { UserIdSchema, TimestampSchema } from "./userSchema";

export const CardIdSchema = z.string().brand("CardId");
export const SetIdSchema = z.string().brand("SetId");

/** One side of a card. Text is required; media is optional. */
export const CardSideSchema = z.object({
  text: z.string(),
  imageUrl: z.string().url().optional(),
  audioUrl: z.string().url().optional(),
});

export const CardSchema = z.object({
  id: CardIdSchema,
  setId: SetIdSchema, // a card belongs to exactly one set; copying a set clones its cards
  position: z.number().int().nonnegative(), // order inside the set, starting at 0
  term: CardSideSchema,
  definition: CardSideSchema,
  hint: z.string().optional(),
  notes: z.string().optional(), // example sentence, mnemonic, source
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

/**
 * private  - owner only
 * unlisted - anyone with the link
 * class    - members of classes the set has been added to
 * public   - anyone, and shown in search
 */
export const VisibilitySchema = z.enum([
  "private",
  "password",
  "class",
  "public",
]);

export const StudySetSchema = z.object({
  id: SetIdSchema,
  ownerId: UserIdSchema,
  title: z.string(),
  description: z.string().optional(),
  termLanguage: z.string().optional(), // BCP 47, used for text-to-speech and the language label
  definitionLanguage: z.string().optional(),
  visibility: VisibilitySchema,
  editableBy: z.enum(["owner", "password"]),
  tags: z.array(z.string().toLowerCase()), // lowercase, for subjects and search
  coverImageUrl: z.string().url().optional(),
  cardCount: z.number().int().nonnegative(), // denormalised; keep in step with the cards table
  forkedFromSetId: SetIdSchema.optional(), // set when a user copies someone else's set
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
  deletedAt: TimestampSchema.optional(), // soft delete
});

export const StudySetWithCardsSchema = StudySetSchema.extend({
  cards: z.array(CardSchema),
});

// Type exports
export type CardId = z.infer<typeof CardIdSchema>;
export type SetId = z.infer<typeof SetIdSchema>;
export type CardSide = z.infer<typeof CardSideSchema>;
export type Card = z.infer<typeof CardSchema>;
export type Visibility = z.infer<typeof VisibilitySchema>;
export type StudySet = z.infer<typeof StudySetSchema>;
export type StudySetWithCards = z.infer<typeof StudySetWithCardsSchema>;
