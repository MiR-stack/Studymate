import { describe, expect, it } from "vitest";

import { filterSets, type LibrarySet } from "@/lib/library";

const sets: LibrarySet[] = [
  { id: "a", title: "Untitled", terms: 0, draft: true, lastActivity: "Dec 17, 2026" },
  { id: "b", title: "BTF_chapter_07", terms: 54, draft: false, lastActivity: "Dec 13, 2026" },
  { id: "c", title: "Assurance_Chapter_2", terms: 10, draft: false, lastActivity: "Apr 6, 2026" },
];

describe("filterSets", () => {
  it("shows every set for All with no search text", () => {
    expect(filterSets(sets, "all", "").map((set) => set.id)).toEqual(["a", "b", "c"]);
  });

  it("separates drafts from finished sets", () => {
    expect(filterSets(sets, "drafts", "").map((set) => set.id)).toEqual(["a"]);
    expect(filterSets(sets, "created", "").map((set) => set.id)).toEqual(["b", "c"]);
  });

  it("matches titles regardless of case", () => {
    expect(filterSets(sets, "all", " chapter ").map((set) => set.id)).toEqual(["b", "c"]);
    expect(filterSets(sets, "drafts", "btf")).toEqual([]);
  });
});
