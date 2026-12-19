import type { cards, studySets, folders } from "../db/schema";

type CardRow = typeof cards.$inferSelect;
type SetRow = typeof studySets.$inferSelect;
type FolderRow = typeof folders.$inferSelect;

export function toUnix(date: Date | null | undefined): number | undefined {
  if (!date) return undefined;
  return date.getTime();
}

export function mapCard(row: CardRow, starred?: boolean) {
  return {
    id: row.id,
    setId: row.setId,
    position: row.position,
    term: {
      text: row.termText,
      ...(row.termImageUrl ? { imageUrl: row.termImageUrl } : {}),
      ...(row.termAudioUrl ? { audioUrl: row.termAudioUrl } : {}),
    },
    definition: {
      text: row.definitionText,
      ...(row.definitionImageUrl ? { imageUrl: row.definitionImageUrl } : {}),
      ...(row.definitionAudioUrl ? { audioUrl: row.definitionAudioUrl } : {}),
    },
    ...(row.hint ? { hint: row.hint } : {}),
    ...(row.notes ? { notes: row.notes } : {}),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
    ...(starred !== undefined ? { starred } : {}),
  };
}

export function mapStudySet(row: SetRow) {
  return {
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    ...(row.description ? { description: row.description } : {}),
    ...(row.termLanguage ? { termLanguage: row.termLanguage } : {}),
    ...(row.definitionLanguage ? { definitionLanguage: row.definitionLanguage } : {}),
    visibility: row.visibility,
    editableBy: row.editableBy,
    tags: row.tags ?? [],
    ...(row.coverImageUrl ? { coverImageUrl: row.coverImageUrl } : {}),
    cardCount: row.cardCount,
    ...(row.forkedFromSetId ? { forkedFromSetId: row.forkedFromSetId } : {}),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
    ...(row.deletedAt ? { deletedAt: row.deletedAt.getTime() } : {}),
  };
}

export function mapFolder(row: FolderRow, extras?: { setCount?: number }) {
  return {
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    ...(row.description ? { description: row.description } : {}),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
    ...(extras?.setCount !== undefined ? { setCount: extras.setCount } : {}),
  };
}
