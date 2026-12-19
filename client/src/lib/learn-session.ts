import type { StudyCard } from "@/lib/study-sets";
import { seededRandom, shuffle } from "@/lib/test-builder";

/** How many questions are asked before the progress summary is shown. */
export const ROUND_SIZE = 7;

export type LearnSession = {
  total: number;
  /** Card ids not answered correctly yet, in the order they will be asked. */
  remaining: string[];
  correct: string[];
  /** Card ids asked in the current round. */
  round: string[];
  /** Index of the question on screen; equal to round.length once the round is over. */
  position: number;
};

export function startLearn(ids: readonly string[]): LearnSession {
  return {
    total: ids.length,
    remaining: [...ids],
    correct: [],
    round: ids.slice(0, ROUND_SIZE),
    position: 0,
  };
}

/** Record the answer to the question on screen; a missed card goes to the back of the line. */
export function answerLearn(session: LearnSession, right: boolean): LearnSession {
  const id = session.round[session.position];
  if (id === undefined) return session;
  const rest = session.remaining.filter((item) => item !== id);
  return {
    ...session,
    remaining: right ? rest : [...rest, id],
    correct: right ? [...session.correct, id] : session.correct,
    position: session.position + 1,
  };
}

export const roundFinished = (session: LearnSession) => session.position >= session.round.length;
export const learnFinished = (session: LearnSession) => session.remaining.length === 0;

export function nextRound(session: LearnSession): LearnSession {
  return { ...session, round: session.remaining.slice(0, ROUND_SIZE), position: 0 };
}

export const progressPercent = (correct: number, total: number) =>
  total === 0 ? 0 : Math.round((correct / total) * 100);

/** The right term mixed with up to three others; the same card always gets the same choices. */
export function choicesFor(cards: readonly StudyCard[], index: number): string[] {
  const card = cards[index];
  if (!card) return [];
  const random = seededRandom(index + 1);
  const wrong = shuffle(
    [...new Set(cards.map((item) => item.term))].filter((term) => term !== card.term),
    random,
  );
  return shuffle([card.term, ...wrong.slice(0, 3)], random);
}
