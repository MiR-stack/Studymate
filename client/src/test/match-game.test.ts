import { describe, expect, it } from "vitest";

import { bestTime, buildBoard, isPair, MATCH_PAIRS, matchSeconds } from "@/lib/match-game";
import { seededRandom } from "@/lib/test-builder";

const cards = Array.from({ length: 20 }, (_, index) => ({
  term: `term ${index}`,
  definition: `definition ${index}`,
}));

describe("match game", () => {
  it("lays out six terms with their six definitions", () => {
    const board = buildBoard(cards, seededRandom(1));
    expect(board).toHaveLength(MATCH_PAIRS * 2);
    for (const tile of board) {
      expect(board.filter((other) => isPair(tile, other))).toHaveLength(1);
    }
  });

  it("uses only the chosen cards when asked, and a term never pairs with another card", () => {
    const board = buildBoard(cards, seededRandom(2), [3, 7]);
    expect(board.map((tile) => tile.card).sort()).toEqual([3, 3, 7, 7]);
    const [a] = board;
    const stranger = board.find((tile) => tile.card !== a?.card);
    if (!a || !stranger) throw new Error("expected tiles");
    expect(isPair(a, stranger)).toBe(false);
    expect(isPair(a, a)).toBe(false);
  });

  it("adds one second to the time for every wrong match", () => {
    expect(matchSeconds(13_700, 0)).toBe(13.7);
    expect(matchSeconds(13_700, 3)).toBe(16.7);
  });

  it("keeps the fastest time as the best time", () => {
    expect(bestTime(null, 105.1)).toBe(105.1);
    expect(bestTime(105.1, 63.3)).toBe(63.3);
    expect(bestTime(63.3, 80)).toBe(63.3);
  });
});
