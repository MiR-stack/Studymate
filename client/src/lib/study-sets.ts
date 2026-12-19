import { ApiError, api, type ApiCard, type ApiStudySet } from "@/lib/api";

export type StudyCard = {
  id?: string;
  setId?: string;
  term: string;
  definition: string;
  starred?: boolean;
};

export type StudySet = { id: string; title: string; cards: StudyCard[] };

export const sideText = (side: { text: string } | string | undefined) =>
  typeof side === "string" ? side : (side?.text ?? "");

export function toStudyCard(card: ApiCard): StudyCard {
  return {
    id: card.id,
    setId: card.setId,
    term: sideText(card.term),
    definition: sideText(card.definition),
    starred: card.starred,
  };
}

export function toStudySet(set: ApiStudySet): StudySet {
  return {
    id: set.id,
    title: set.title,
    cards: (set.cards ?? []).map(toStudyCard),
  };
}

/** Loads a set, or every card in a folder when the id is `folder-{folderId}`. */
export async function loadStudyTarget(id: string): Promise<StudySet | null> {
  try {
    if (id.startsWith("folder-")) {
      const folder = await api.getFolder(id.slice("folder-".length));
      const sets = await Promise.all((folder.sets ?? []).map((set) => api.getSet(set.id)));
      return {
        id,
        title: folder.name,
        cards: sets.flatMap((set) => (set.cards ?? []).map(toStudyCard)),
      };
    }
    return toStudySet(await api.getSet(id));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}
