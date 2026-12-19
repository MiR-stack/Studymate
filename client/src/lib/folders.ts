import type { ApiFolder } from "@/lib/api";
import type { LibrarySet } from "@/lib/library";
import type { StudySet } from "@/lib/study-sets";

export type Folder = { id: string; name: string; setIds: string[]; setCount?: number };

export function toFolder(folder: ApiFolder): Folder {
  return {
    id: folder.id,
    name: folder.name,
    setIds: folder.sets?.map((set) => set.id) ?? [],
    setCount: folder.setCount,
  };
}
export type FolderSort = "recent" | "alphabetical";

export const folderSortLabel: Record<FolderSort, string> = {
  recent: "Recent",
  alphabetical: "Alphabetical",
};

const studyPrefix = "folder-";

/** The id the study modes use for a whole folder. */
export const folderStudyId = (folderId: string) => `${studyPrefix}${folderId}`;

export const itemCount = (folder: Folder) => {
  const count = folder.setIds.length > 0 ? folder.setIds.length : (folder.setCount ?? 0);
  return count === 1 ? "1 item" : `${count} items`;
};

/** Adds the set to the folder, or takes it out when it is already there. */
export function toggleSet(folder: Folder, setId: string): Folder {
  const setIds = folder.setIds.includes(setId)
    ? folder.setIds.filter((id) => id !== setId)
    : [...folder.setIds, setId];
  return { ...folder, setIds, setCount: setIds.length };
}

/** The folder's sets whose title contains the search text, in the chosen order. */
export function folderSets(
  folder: Folder,
  sets: readonly LibrarySet[],
  sort: FolderSort,
  query: string,
): LibrarySet[] {
  const needle = query.trim().toLowerCase();
  const found = sets.filter(
    (set) =>
      folder.setIds.includes(set.id) && (needle === "" || set.title.toLowerCase().includes(needle)),
  );
  return sort === "alphabetical"
    ? found.sort((a, b) => a.title.localeCompare(b.title))
    : found.sort((a, b) => Date.parse(b.lastActivity) - Date.parse(a.lastActivity));
}

/** Every card of the folder's sets as one set, in the order the sets were added. */
export function folderStudySet(
  folder: Folder,
  lookup: (id: string) => StudySet | undefined,
): StudySet {
  return {
    id: folderStudyId(folder.id),
    title: folder.name,
    cards: folder.setIds.flatMap((id) => lookup(id)?.cards ?? []),
  };
}

/** A URL-safe id for a new folder that no existing folder uses. */
export function newFolderId(name: string, taken: readonly string[]): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "folder";
  let id = base;
  for (let n = 2; taken.includes(id); n += 1) id = `${base}-${n}`;
  return id;
}
