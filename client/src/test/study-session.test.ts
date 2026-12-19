import { describe, expect, it } from "vitest";

import {
  answer,
  continueWithLearning,
  hintFor,
  isFinished,
  startSession,
  step,
  toggleShuffle,
  undo,
} from "@/lib/study-session";

const ids = ["a", "b", "c", "d", "e", "f"];

describe("study session", () => {
  it("counts Know and Still learning and moves to the next card", () => {
    let s = startSession(ids);
    s = answer(s, "know", "basic");
    s = answer(s, "know", "basic");
    s = answer(s, "learning", "basic");
    expect(s.known).toEqual(["a", "b"]);
    expect(s.learning).toEqual(["c"]);
    expect(s.position).toBe(3);
  });

  it("undo takes back the last answer", () => {
    const first = answer(startSession(ids), "know", "basic");
    const second = answer(first, "learning", "basic");
    const back = undo(second);
    expect(back.position).toBe(1);
    expect(back.known).toEqual(["a"]);
    expect(back.learning).toEqual([]);
    expect(undo(startSession(ids)).position).toBe(0);
  });

  it("spaced repetition brings a missed card back three cards later", () => {
    const s = answer(startSession(ids), "learning", "spaced");
    expect(s.queue).toEqual(["b", "c", "d", "a", "e", "f"]);
    expect(s.position).toBe(0);
    expect(s.learning).toEqual(["a"]);
  });

  it("spaced repetition only finishes once every card is known", () => {
    let s = startSession(["a", "b"]);
    s = answer(s, "know", "spaced");
    s = answer(s, "learning", "spaced");
    expect(isFinished(s)).toBe(false);
    expect(s.queue[s.position]).toBe("b");
    s = answer(s, "know", "spaced");
    expect(isFinished(s)).toBe(true);
    expect(s.learning).toEqual([]);
  });

  it("browsing steps stay within the set", () => {
    const s = startSession(["a", "b"]);
    expect(step(s, -1).position).toBe(0);
    expect(step(step(step(s, 1), 1), 1).position).toBe(2);
  });

  it("shuffle leaves seen cards alone and switching it off restores the order", () => {
    const s = answer(answer(startSession(ids), "know", "basic"), "know", "basic");
    const shuffled = toggleShuffle(s, () => 0);
    expect(shuffled.queue.slice(0, 2)).toEqual(["a", "b"]);
    expect([...shuffled.queue].sort()).toEqual(ids);
    expect(shuffled.queue).not.toEqual(ids);
    expect(toggleShuffle(shuffled).queue).toEqual(ids);
  });

  it("a new round holds only the cards still being learned", () => {
    let s = startSession(["a", "b", "c"]);
    s = answer(s, "know", "basic");
    s = answer(s, "learning", "basic");
    s = answer(s, "learning", "basic");
    const next = continueWithLearning(s);
    expect(next.queue).toEqual(["b", "c"]);
    expect(next.known).toEqual(["a"]);
    expect(next.learning).toEqual([]);
    expect(next.position).toBe(0);
  });

  it("a hint keeps the first letter of each word", () => {
    expect(hintFor("Working capital")).toBe("W______ c______");
  });
});
