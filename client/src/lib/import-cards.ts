export type ImportedCard = { term: string; definition: string };

export const TAB = "\t";
export const NEW_LINE = "\n";

/** Turns what was typed in a Custom box into a separator: "\n" and "\t" may be typed as text; empty falls back. */
export function customSeparator(raw: string, fallback: string): string {
  const value = raw.replaceAll("\\n", "\n").replaceAll("\\t", "\t");
  return value === "" ? fallback : value;
}

/** Example text for the paste box, written with the separators currently chosen. */
export function importPlaceholder(termSeparator: string, cardSeparator: string): string {
  return [1, 2, 3]
    .map((n) => `Word ${n}${termSeparator}Definition ${n}`)
    .join(cardSeparator);
}

/** Splits pasted text into cards; the first term separator in a card divides term from definition. */
export function parseImport(
  text: string,
  termSeparator: string,
  cardSeparator: string,
): ImportedCard[] {
  if (termSeparator === "" || cardSeparator === "") return [];
  return text
    .replaceAll("\r\n", "\n")
    .split(cardSeparator)
    .map((chunk) => {
      const at = chunk.indexOf(termSeparator);
      return at === -1
        ? { term: chunk.trim(), definition: "" }
        : {
            term: chunk.slice(0, at).trim(),
            definition: chunk.slice(at + termSeparator.length).trim(),
          };
    })
    .filter((card) => card.term !== "" || card.definition !== "");
}
