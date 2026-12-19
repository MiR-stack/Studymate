export type Sorting = "browsing" | "basic" | "spaced";
export type Answer = "know" | "learning";

type Snapshot = {
  /** Card ids in the order they are shown. */
  queue: string[];
  /** Index of the card on screen; equal to queue.length once the round is finished. */
  position: number;
  known: string[];
  learning: string[];
};

export type Session = Snapshot & {
  history: Snapshot[];
  /** The order the round started in, restored when shuffle is switched off. */
  original: string[];
  shuffled: boolean;
};

/** How many cards pass before a missed card comes back with spaced repetition. */
export const SPACED_GAP = 3;

export function startSession(ids: readonly string[]): Session {
  return {
    queue: [...ids],
    original: [...ids],
    position: 0,
    known: [],
    learning: [],
    history: [],
    shuffled: false,
  };
}

export const isFinished = (session: Session) => session.position >= session.queue.length;

const snapshot = ({ queue, position, known, learning }: Session): Snapshot => ({
  queue,
  position,
  known,
  learning,
});

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
const remove = (list: string[], id: string) => list.filter((item) => item !== id);

/** Mark the card on screen as known or still learning and move on. */
export function answer(session: Session, result: Answer, sorting: Sorting): Session {
  const id = session.queue[session.position];
  if (id === undefined) return session;
  const history = [...session.history, snapshot(session)];

  if (result === "know") {
    return {
      ...session,
      history,
      known: add(session.known, id),
      learning: remove(session.learning, id),
      position: session.position + 1,
    };
  }

  if (sorting === "spaced") {
    // The missed card returns a few cards later, so the round ends only when all are known.
    const rest = session.queue.filter((_, index) => index !== session.position);
    rest.splice(Math.min(session.position + SPACED_GAP, rest.length), 0, id);
    return { ...session, history, queue: rest, learning: add(session.learning, id) };
  }

  return {
    ...session,
    history,
    learning: add(session.learning, id),
    known: remove(session.known, id),
    position: session.position + 1,
  };
}

/** Move to the previous or next card without recording an answer. */
export function step(session: Session, direction: 1 | -1): Session {
  const position = Math.min(Math.max(session.position + direction, 0), session.queue.length);
  return position === session.position ? session : { ...session, position };
}

export function undo(session: Session): Session {
  const previous = session.history.at(-1);
  if (!previous) return session;
  return { ...session, ...previous, history: session.history.slice(0, -1) };
}

/** Shuffle the cards not yet seen, or put them back in their starting order. */
export function toggleShuffle(session: Session, random: () => number = Math.random): Session {
  const seen = session.queue.slice(0, session.position);
  const rest = session.queue.slice(session.position);
  if (session.shuffled) {
    rest.sort((a, b) => session.original.indexOf(a) - session.original.indexOf(b));
  } else {
    for (let i = rest.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const a = rest[i];
      const b = rest[j];
      if (a !== undefined && b !== undefined) {
        rest[i] = b;
        rest[j] = a;
      }
    }
  }
  return { ...session, queue: [...seen, ...rest], shuffled: !session.shuffled };
}

/** Start another round with only the cards still being learned, keeping the Know count. */
export function continueWithLearning(session: Session): Session {
  return { ...startSession(session.learning), known: session.known };
}

/** The first letter of every word, with the rest hidden. */
export function hintFor(text: string): string {
  return text.replace(/([\p{L}\p{N}])([\p{L}\p{N}]*)/gu, (_, first: string, rest: string) =>
    first + "_".repeat(rest.length),
  );
}
