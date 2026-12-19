import type { StudyCard } from "@/lib/study-sets";
import { shuffle } from "@/lib/test-builder";

/** How many term and definition pairs one game puts on the board. */
export const MATCH_PAIRS = 6;
/** Seconds added to the clock for every wrong match. */
export const MISS_PENALTY = 1;

export type MatchTile = {
  id: string;
  /** Position of the tile's card in the set; two tiles with the same card are a pair. */
  card: number;
  side: "term" | "definition";
  text: string;
};

/** Pick up to six cards at random and lay out their terms and definitions in a mixed order. */
export function buildBoard(
  cards: readonly StudyCard[],
  random: () => number,
  only?: readonly number[],
): MatchTile[] {
  const seen = new Set<string>();
  const picked: number[] = [];
  for (const index of shuffle(only ?? cards.map((_, at) => at), random)) {
    const card = cards[index];
    if (!card || card.term.trim() === "" || card.definition.trim() === "") continue;
    // Two tiles with the same words could never be told apart, so only one such card is used.
    if (seen.has(card.term) || seen.has(card.definition)) continue;
    seen.add(card.term).add(card.definition);
    picked.push(index);
    if (picked.length === MATCH_PAIRS) break;
  }
  const tiles = picked.flatMap((index): MatchTile[] => {
    const card = cards[index];
    if (!card) return [];
    return [
      { id: `${index}:term`, card: index, side: "term", text: card.term },
      { id: `${index}:definition`, card: index, side: "definition", text: card.definition },
    ];
  });
  return shuffle(tiles, random);
}

export const isPair = (a: MatchTile, b: MatchTile) => a.card === b.card && a.side !== b.side;

/** The score: time played plus the penalty for every wrong match, to a tenth of a second. */
export const matchSeconds = (elapsedMs: number, misses: number) =>
  Math.round((Math.max(elapsedMs, 0) / 1000 + misses * MISS_PENALTY) * 10) / 10;

export const formatSeconds = (seconds: number) => seconds.toFixed(1);

/** The lower of the best time so far and a new time. */
export const bestTime = (best: number | null, seconds: number) =>
  best === null ? seconds : Math.min(best, seconds);
