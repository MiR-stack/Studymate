import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("shows the landing page at / and keeps the study pages behind sign-in", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const ids = (path: string) => router.matchRoutes(path).map((match) => match.routeId);

    expect(ids("/")).not.toContain("/_authenticated");
    expect(ids("/auth")).not.toContain("/_authenticated");
    for (const path of ["/home", "/flashcards", "/create-set", "/folders/btf", "/study/btf", "/learn/btf", "/test/btf", "/match/btf"]) {
      expect(ids(path)).toContain("/_authenticated");
    }
  });
});
