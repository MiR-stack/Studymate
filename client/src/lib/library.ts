import type { ApiStudySet } from "@/lib/api";

export type LibrarySet = {
  id: string;
  title: string;
  terms: number;
  draft: boolean;
  lastActivity: string;
};

export type LibraryShow = "all" | "created" | "drafts";

export const libraryShowLabel: Record<LibraryShow, string> = {
  all: "All",
  created: "Created by you",
  drafts: "Drafts",
};

export function isLibraryShow(value: unknown): value is LibraryShow {
  return value === "all" || value === "created" || value === "drafts";
}

/** Sets matching the chosen filter whose title contains the search text, ignoring case. */
export function filterSets(sets: readonly LibrarySet[], show: LibraryShow, query: string): LibrarySet[] {
  const needle = query.trim().toLowerCase();
  return sets.filter((set) => {
    if (show === "created" && set.draft) return false;
    if (show === "drafts" && !set.draft) return false;
    return needle === "" || set.title.toLowerCase().includes(needle);
  });
}

export function formatActivity(at: number) {
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function toLibrarySet(set: Pick<ApiStudySet, "id" | "title" | "cardCount" | "updatedAt">): LibrarySet {
  return {
    id: set.id,
    title: set.title,
    terms: set.cardCount,
    draft: set.cardCount === 0,
    lastActivity: formatActivity(set.updatedAt),
  };
}
