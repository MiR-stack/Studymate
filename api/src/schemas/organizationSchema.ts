import { z } from "zod";
import { UserIdSchema, TimestampSchema } from "./userSchema";
import { SetIdSchema } from "./contentSchema";

export const FolderIdSchema = z.string().brand("FolderId");

export const FolderSchema = z.object({
  id: FolderIdSchema,
  ownerId: UserIdSchema,
  name: z.string(),
  description: z.string().optional(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

/** PK (folderId, setId) */
export const FolderSetSchema = z.object({
  folderId: FolderIdSchema,
  setId: SetIdSchema,
  position: z.number().int().nonnegative(),
  addedAt: TimestampSchema,
});

// Type exports
export type FolderId = z.infer<typeof FolderIdSchema>;
export type Folder = z.infer<typeof FolderSchema>;
export type FolderSet = z.infer<typeof FolderSetSchema>;
