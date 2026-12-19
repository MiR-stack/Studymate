import type { StudyCard } from "@/lib/study-sets";

export type QuestionType = "trueFalse" | "multipleChoice" | "matching" | "written";
export type Side = "term" | "definition";
export type AnswerWith = Side | "both";

export type TestConfig = {
  count: number;
  answerWith: AnswerWith;
  types: Record<QuestionType, boolean>;
};

/** Question types in the order their sections appear in a test. */
export const questionTypes: { value: QuestionType; label: string }[] = [
  { value: "trueFalse", label: "True/False" },
  { value: "multipleChoice", label: "Multiple choice" },
  { value: "matching", label: "Matching" },
  { value: "written", label: "Written" },
];

export type Question = {
  type: QuestionType;
  /** Which side of the card is shown as the question. */
  promptSide: Side;
  prompt: string;
  /** The other side of the same card. */
  answer: string;
  /** Choices for multiple choice and matching questions. */
  options: string[];
  /** The answer offered by a true/false question, right or wrong. */
  proposed: string | null;
  cardId?: string;
};

/** A chosen or typed answer; null is "Don't know", undefined is not answered yet. */
export type TestResponse = string | null | undefined;

const MATCHING_GROUP = 5;

/** A repeatable random source, so the same seed always builds the same test. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a !== undefined && b !== undefined) {
      result[i] = b;
      result[j] = a;
    }
  }
  return result;
}

export const clampCount = (count: number, max: number) =>
  Math.min(Math.max(Number.isFinite(count) ? Math.round(count) : max, 1), Math.max(max, 1));

const other = (side: Side): Side => (side === "term" ? "definition" : "term");

/** Pick cards at random and turn them into questions, split evenly over the chosen types. */
export function buildTest(
  cards: readonly StudyCard[],
  config: TestConfig,
  random: () => number,
): Question[] {
  const enabled = questionTypes.map((type) => type.value).filter((type) => config.types[type]);
  if (enabled.length === 0 || cards.length === 0) return [];

  const count = clampCount(config.count, cards.length);
  const picked = shuffle(cards, random).slice(0, count);
  const pickSide = (): Side =>
    config.answerWith === "both" ? (random() < 0.5 ? "term" : "definition") : config.answerWith;
  const wrongAnswers = (card: StudyCard, side: Side) =>
    shuffle(
      [...new Set(cards.map((item) => item[side]))].filter((text) => text !== card[side]),
      random,
    );

  const questions: Question[] = [];
  const base = Math.floor(count / enabled.length);
  const extra = count % enabled.length;
  let start = 0;

  enabled.forEach((type, index) => {
    const size = base + (index < extra ? 1 : 0);
    const group = picked.slice(start, start + size);
    start += size;

    if (type === "matching") {
      for (let at = 0; at < group.length; at += MATCHING_GROUP) {
        const chunk = group.slice(at, at + MATCHING_GROUP);
        const side = pickSide();
        const options = shuffle([...new Set(chunk.map((card) => card[side]))], random);
        for (const card of chunk) {
          questions.push({
            type,
            promptSide: other(side),
            prompt: card[other(side)],
            answer: card[side],
            options,
            proposed: null,
            cardId: card.id,
          });
        }
      }
      return;
    }

    for (const card of group) {
      const side = pickSide();
      const wrong = wrongAnswers(card, side);
      const firstWrong = wrong[0];
      questions.push({
        type,
        promptSide: other(side),
        prompt: card[other(side)],
        answer: card[side],
        options:
          type === "multipleChoice" ? shuffle([card[side], ...wrong.slice(0, 3)], random) : [],
        proposed:
          type === "trueFalse"
            ? firstWrong !== undefined && random() < 0.5
              ? firstWrong
              : card[side]
            : null,
        cardId: card.id,
      });
    }
  });

  return questions;
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

export function isCorrect(question: Question, response: TestResponse): boolean {
  if (response === null || response === undefined) return false;
  if (question.type === "trueFalse") {
    return response === (question.proposed === question.answer ? "true" : "false");
  }
  if (question.type === "written") return normalize(response) === normalize(question.answer);
  return response === question.answer;
}

export const countCorrect = (questions: readonly Question[], responses: readonly TestResponse[]) =>
  questions.filter((question, index) => isCorrect(question, responses[index])).length;

/** Positions of the questions that were neither answered nor marked "Don't know". */
export const skippedQuestions = (
  questions: readonly Question[],
  responses: readonly TestResponse[],
) => questions.flatMap((_, index) => (responses[index] === undefined ? [index] : []));

/** The cards a test asked about, one row each, in question order. */
export function testedTerms(questions: readonly Question[]): (StudyCard & { id: string })[] {
  const seen = new Set<string>();
  const terms: (StudyCard & { id: string })[] = [];
  for (const question of questions) {
    const term = question.promptSide === "term" ? question.prompt : question.answer;
    const definition = question.promptSide === "term" ? question.answer : question.prompt;
    const id = `${term}\u0000${definition}`;
    if (seen.has(id)) continue;
    seen.add(id);
    terms.push({ id, term, definition });
  }
  return terms;
}

/** How long a test took: seconds under a minute, otherwise whole minutes rounded down. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return whole < 60 ? `${whole} sec` : `${Math.floor(whole / 60)} min`;
}
