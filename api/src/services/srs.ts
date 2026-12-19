/** SM-2-style spaced repetition. difficulty is easiness factor * 100 (min 130). */

export const MIN_DIFFICULTY = 130;
export const DEFAULT_DIFFICULTY = 250;
export const MAX_LEVEL = 4;

export type SrsState = {
  difficulty: number;
  intervalDays: number;
  lastReview: Date;
  dueAt: Date;
  reviewCount: number;
  lapseCount: number;
};

export type SrsResult = SrsState & {
  levelAfter: number;
  intervalAfterDays: number;
};

export function levelFromInterval(intervalDays: number): number {
  if (intervalDays <= 0) return 0;
  if (intervalDays === 1) return 1;
  if (intervalDays < 7) return 2;
  if (intervalDays < 21) return 3;
  return MAX_LEVEL;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function applyAnswer(
  current: SrsState | null,
  correct: boolean,
  now: Date,
): SrsResult {
  const reviewCount = (current?.reviewCount ?? 0) + 1;
  const lastReview = now;

  if (!correct) {
    const difficulty = Math.max(
      MIN_DIFFICULTY,
      (current?.difficulty ?? DEFAULT_DIFFICULTY) - 20,
    );
    const intervalDays = 0;
    return {
      difficulty,
      intervalDays,
      lastReview,
      dueAt: now,
      reviewCount,
      lapseCount: (current?.lapseCount ?? 0) + 1,
      levelAfter: 0,
      intervalAfterDays: intervalDays,
    };
  }

  // quality 4 = "correct"
  const prevEF = (current?.difficulty ?? DEFAULT_DIFFICULTY) / 100;
  const q = 4;
  const nextEF = Math.max(
    MIN_DIFFICULTY / 100,
    prevEF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );
  const difficulty = Math.round(nextEF * 100);

  let intervalDays: number;
  const prevInterval = current?.intervalDays ?? 0;
  if (!current || prevInterval <= 0) {
    intervalDays = 1;
  } else if (prevInterval === 1) {
    intervalDays = 6;
  } else {
    intervalDays = Math.max(1, Math.round(prevInterval * nextEF));
  }

  return {
    difficulty,
    intervalDays,
    lastReview,
    dueAt: addDays(now, intervalDays),
    reviewCount,
    lapseCount: current?.lapseCount ?? 0,
    levelAfter: levelFromInterval(intervalDays),
    intervalAfterDays: intervalDays,
  };
}

export function isMastered(intervalDays: number, level?: number): boolean {
  const resolved = level ?? levelFromInterval(intervalDays);
  return resolved >= 3;
}
