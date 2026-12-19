import { describe, expect, it } from "vitest";

import {
  answerLearn,
  choicesFor,
  learnFinished,
  nextRound,
  progressPercent,
  roundFinished,
  ROUND_SIZE,
  startLearn,
} from "@/lib/learn-session";

const ids = Array.from({ length: 10 }, (_, index) => String(index));

describe("learn session", () => {
  it("shows 14 correct out of 54 as 26% progress", () => {
    expect(progressPercent(14, 54)).toBe(26);
    expect(progressPercent(0, 0)).toBe(0);
  });

  it("asks a round of seven questions, then stops for the summary", () => {
    let s = startLearn(ids);
    expect(s.round).toHaveLength(ROUND_SIZE);
    for (let i = 0; i < ROUND_SIZE; i += 1) {
      expect(roundFinished(s)).toBe(false);
      s = answerLearn(s, true);
    }
    expect(roundFinished(s)).toBe(true);
    expect(s.correct).toHaveLength(7);
    expect(nextRound(s).round).toEqual(["7", "8", "9"]);
  });

  it("a missed card is not counted and comes back after the others", () => {
    let s = answerLearn(startLearn(["a", "b", "c"]), false);
    s = answerLearn(s, true);
    s = answerLearn(s, true);
    expect(s.correct).toEqual(["b", "c"]);
    expect(learnFinished(s)).toBe(false);
    s = nextRound(s);
    expect(s.round).toEqual(["a"]);
    expect(learnFinished(answerLearn(s, true))).toBe(true);
  });

  it("offers the right term among four different choices", () => {
    const cards = ["a", "b", "c", "d", "e"].map((term) => ({ term, definition: `${term}!` }));
    const choices = choicesFor(cards, 2);
    expect(choices).toContain("c");
    expect(new Set(choices).size).toBe(4);
  });
});
