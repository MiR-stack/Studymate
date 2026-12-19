import { describe, expect, it } from "vitest";

import { customSeparator, importPlaceholder, parseImport } from "@/lib/import-cards";

describe("importPlaceholder", () => {
  it("shows the example with the chosen separators", () => {
    expect(importPlaceholder("\t", "\n")).toBe(
      "Word 1\tDefinition 1\nWord 2\tDefinition 2\nWord 3\tDefinition 3",
    );
    expect(importPlaceholder(",", ";")).toBe(
      "Word 1,Definition 1;Word 2,Definition 2;Word 3,Definition 3",
    );
    expect(importPlaceholder(customSeparator(" - ", "\t"), customSeparator("\\n\\n", "\n"))).toBe(
      "Word 1 - Definition 1\n\nWord 2 - Definition 2\n\nWord 3 - Definition 3",
    );
  });
});

describe("parseImport", () => {
  it("reads one card per line with a tab between term and definition", () => {
    expect(parseImport("bangladesh\tbest country\n\ncat\tgato\n", "\t", "\n")).toEqual([
      { term: "bangladesh", definition: "best country" },
      { term: "cat", definition: "gato" },
    ]);
  });

  it("follows comma and semicolon separators, splitting only on the first comma", () => {
    expect(parseImport("a,b, c;d", ",", ";")).toEqual([
      { term: "a", definition: "b, c" },
      { term: "d", definition: "" },
    ]);
  });
});
