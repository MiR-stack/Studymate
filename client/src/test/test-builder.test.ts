import { describe, expect, it } from "vitest";

import {
  buildTest,
  countCorrect,
  formatDuration,
  isCorrect,
  seededRandom,
  skippedQuestions,
  testedTerms,
  type TestConfig,
} from "@/lib/test-builder";

const cards = Array.from({ length: 30 }, (_, index) => ({
  term: `term ${index}`,
  definition: `definition ${index}`,
}));

const config = (patch: Partial<TestConfig> = {}): TestConfig => ({
  count: 20,
  answerWith: "both",
  types: { trueFalse: false, multipleChoice: true, matching: false, written: false },
  ...patch,
});

describe("test builder", () => {
  it("builds the requested number of questions and never more than the set has", () => {
    expect(buildTest(cards, config(), seededRandom(1))).toHaveLength(20);
    expect(buildTest(cards, config({ count: 99 }), seededRandom(1))).toHaveLength(30);
  });

  it("answers with the chosen side only", () => {
    const withTerm = buildTest(cards, config({ answerWith: "term" }), seededRandom(2));
    expect(withTerm.every((q) => q.promptSide === "definition" && q.answer.startsWith("term"))).toBe(true);
    const withDefinition = buildTest(cards, config({ answerWith: "definition" }), seededRandom(2));
    expect(withDefinition.every((q) => q.promptSide === "term" && q.answer.startsWith("definition"))).toBe(true);
  });

  it("gives each multiple choice question four different choices including the right one", () => {
    for (const question of buildTest(cards, config(), seededRandom(3))) {
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(question.answer);
    }
  });

  it("splits the questions over the switched-on types, in section order", () => {
    const questions = buildTest(
      cards,
      config({ types: { trueFalse: true, multipleChoice: true, matching: true, written: true } }),
      seededRandom(4),
    );
    expect(questions.map((q) => q.type)).toEqual([
      ...Array<string>(5).fill("trueFalse"),
      ...Array<string>(5).fill("multipleChoice"),
      ...Array<string>(5).fill("matching"),
      ...Array<string>(5).fill("written"),
    ]);
  });

  it("marks answers, counts the score and finds skipped questions", () => {
    const questions = buildTest(cards, config({ count: 3 }), seededRandom(5));
    const [first, second] = questions;
    if (!first || !second) throw new Error("expected questions");
    const wrong = second.options.find((option) => option !== second.answer);
    const responses = [first.answer, wrong];
    expect(isCorrect(first, first.answer)).toBe(true);
    expect(isCorrect(first, null)).toBe(false);
    expect(countCorrect(questions, responses)).toBe(1);
    expect(skippedQuestions(questions, responses)).toEqual([2]);
    expect(skippedQuestions(questions, [...responses, null])).toEqual([]);
  });

  it("accepts a typed answer whatever its capitals and spacing", () => {
    const [question] = buildTest(
      cards,
      config({ count: 1, answerWith: "term", types: { trueFalse: false, multipleChoice: false, matching: false, written: true } }),
      seededRandom(6),
    );
    if (!question) throw new Error("expected a question");
    expect(isCorrect(question, `  ${question.answer.toUpperCase()} `)).toBe(true);
    expect(isCorrect(question, "something else")).toBe(false);
  });

  it("lists every tested card once with its term and definition the right way round", () => {
    const terms = testedTerms(buildTest(cards, config(), seededRandom(3)));
    expect(terms).toHaveLength(20);
    for (const row of terms) {
      expect(row.term).toMatch(/^term \d+$/);
      expect(row.definition).toBe(row.term.replace("term", "definition"));
    }
  });

  it("shows the time taken in seconds under a minute and whole minutes after that", () => {
    expect(formatDuration(42.9)).toBe("42 sec");
    expect(formatDuration(60)).toBe("1 min");
    expect(formatDuration(179)).toBe("2 min");
  });
});
