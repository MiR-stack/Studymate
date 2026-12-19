import { Star, Volume2 } from "lucide-react";

import { progressPercent } from "@/lib/learn-session";
import type { StudyCard } from "@/lib/study-sets";
import { cn } from "@/lib/utils";

const rowButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

export type RoundTerm = StudyCard & { id: string };

export function RoundSummary({
  heading,
  correct,
  total,
  terms,
  starred,
  onToggleStar,
  onSpeak,
}: {
  heading: string;
  correct: number;
  total: number;
  terms: RoundTerm[];
  starred: string[];
  onToggleStar: (id: string) => void;
  onSpeak: (text: string) => void;
}) {
  const percent = progressPercent(correct, total);

  return (
    <div>
      <h1 className="text-3xl leading-tight font-bold sm:text-[40px]">{heading}</h1>
      <p className="mt-6 text-lg font-semibold">
        Total set progress: <span className="text-success">{percent}%</span>
      </p>

      <div className="mt-4 flex items-center">
        <div
          role="progressbar"
          aria-label="Total set progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={correct}
          className="relative h-5 min-w-0 flex-1 rounded-full bg-secondary-strong"
        >
          <div
            className="h-full rounded-full bg-success/80 transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
          <span
            data-testid="learn-correct"
            className="absolute top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-success text-base font-bold text-background"
            style={{ left: `clamp(20px, ${percent}%, calc(100% - 20px))` }}
          >
            {correct}
          </span>
        </div>
        <span
          data-testid="learn-total"
          className="relative -ml-3 flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary-strong text-base font-bold"
        >
          {total}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-4 text-lg font-semibold">
        <span className="text-success">Correct</span>
        <span>Total questions</span>
      </div>

      <hr className="mt-6 border-secondary" />

      <h2 className="mt-9 text-lg font-semibold">Terms studied in this round</h2>
      <ul className="mt-5 space-y-5">
        {terms.map((term) => {
          const isStarred = starred.includes(term.id);
          return (
            <li
              key={term.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 rounded-lg border-2 border-secondary bg-card/50 px-5 py-5 sm:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_auto] sm:gap-x-0 sm:px-8"
            >
              <p className="text-base leading-[26px] sm:pr-8">{term.term}</p>
              <p className="col-start-1 row-start-2 border-t-2 border-secondary pt-3 text-base leading-[26px] sm:col-start-2 sm:row-start-1 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pr-4 sm:pl-8">
                {term.definition}
              </p>
              <div className="col-start-2 row-start-1 flex items-start sm:col-start-3">
                <button
                  type="button"
                  aria-label={isStarred ? `Remove star from ${term.term}` : `Star ${term.term}`}
                  aria-pressed={isStarred}
                  onClick={() => onToggleStar(term.id)}
                  className={rowButton}
                >
                  <Star className={cn("size-[18px]", isStarred && "fill-illo-yellow text-illo-yellow")} />
                </button>
                <button
                  type="button"
                  aria-label={`Read ${term.term} aloud`}
                  onClick={() => onSpeak(`${term.term}. ${term.definition}`)}
                  className={rowButton}
                >
                  <Volume2 className="size-[18px]" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
