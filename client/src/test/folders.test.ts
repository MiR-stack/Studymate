import { describe, expect, it } from "vitest";

import {
  folderSets,
  folderStudySet,
  itemCount,
  newFolderId,
  toggleSet,
  type Folder,
} from "@/lib/folders";
import type { LibrarySet } from "@/lib/library";

const sets: LibrarySet[] = [
  { id: "a", title: "Untitled", terms: 0, draft: true, lastActivity: "Dec 17, 2026" },
  { id: "b", title: "BTF_chapter_07", terms: 54, draft: false, lastActivity: "Dec 13, 2026" },
  { id: "c", title: "Assurance_Chapter_2", terms: 10, draft: false, lastActivity: "Apr 6, 2026" },
];
const folder: Folder = { id: "f", name: "Exam", setIds: ["c", "b"] };

describe("folders", () => {
  it("adds a set that is not in the folder and removes one that is", () => {
    expect(toggleSet(folder, "a").setIds).toEqual(["c", "b", "a"]);
    expect(toggleSet(folder, "c").setIds).toEqual(["b"]);
  });

  it("counts items in the singular and plural", () => {
    expect(itemCount({ ...folder, setIds: ["b"] })).toBe("1 item");
    expect(itemCount(folder)).toBe("2 items");
    expect(itemCount({ ...folder, setIds: [] })).toBe("0 items");
  });

  it("lists only the folder's sets, most recent first or alphabetically", () => {
    expect(folderSets(folder, sets, "recent", "").map((set) => set.id)).toEqual(["b", "c"]);
    expect(folderSets(folder, sets, "alphabetical", "").map((set) => set.id)).toEqual(["c", "b"]);
    expect(folderSets(folder, sets, "recent", "ASSUR").map((set) => set.id)).toEqual(["c"]);
    expect(folderSets(folder, sets, "recent", "untitled")).toEqual([]);
  });

  it("studies every card of the folder's sets together", () => {
    const cards = { b: [{ term: "t1", definition: "d1" }], c: [{ term: "t2", definition: "d2" }] };
    const combined = folderStudySet(folder, (id) =>
      id === "b" || id === "c" ? { id, title: id, cards: cards[id] } : undefined,
    );
    expect(combined.title).toBe("Exam");
    expect(combined.cards.map((card) => card.term)).toEqual(["t2", "t1"]);
  });

  it("gives a new folder an id no other folder has", () => {
    expect(newFolderId("Tax & Law", [])).toBe("tax-law");
    expect(newFolderId("BTF", ["btf", "btf-2"])).toBe("btf-3");
    expect(newFolderId("!!!", [])).toBe("folder");
  });
});
