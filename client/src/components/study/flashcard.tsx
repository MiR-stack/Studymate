import { Keyboard, Lightbulb, Star, Volume2 } from "lucide-react";

import { cn } from "@/lib/utils";

const cornerButton =
  "pointer-events-auto inline-flex h-10 items-center gap-2.5 rounded-full px-3 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong/60 focus-visible:ring-2 focus-visible:ring-ring";

const textSize = (text: string) =>
  text.length > 110 ? "text-xl sm:text-2xl" : "text-2xl sm:text-[40px] sm:leading-[52px]";

type Controls = {
  starred: boolean;
  onToggleStar: () => void;
  onSpeak: (text: string) => void;
};

function Face({
  text,
  second,
  hint,
  hidden = false,
  className,
  onFlip,
  onShowHint,
  starred,
  onToggleStar,
  onSpeak,
}: Controls & {
  text: string;
  /** Shown under the main text when both sides are visible at once. */
  second?: string;
  /** undefined: no hint on this face; null: offered but not revealed yet. */
  hint?: string | null;
  hidden?: boolean;
  className?: string;
  onFlip?: () => void;
  onShowHint?: () => void;
}) {
  return (
    <div
      inert={hidden}
      aria-hidden={hidden}
      className={cn(
        "absolute inset-0 flex flex-col overflow-hidden rounded-2xl bg-secondary backface-hidden",
        className,
      )}
    >
      {onFlip ? (
        <button
          type="button"
          aria-label="Flip card"
          onClick={onFlip}
          className="absolute inset-0 cursor-pointer rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        />
      ) : null}
      <div className="pointer-events-none relative flex items-center justify-between gap-2 px-4 pt-6 sm:px-10">
        {hint === undefined ? (
          <span />
        ) : hint === null ? (
          <button type="button" onClick={onShowHint} className={cornerButton}>
            <Lightbulb className="size-[18px]" />
            Get a hint
          </button>
        ) : (
          <p className="flex min-w-0 items-center gap-2.5 px-3 text-base font-semibold tracking-wide">
            <Lightbulb className="size-[18px] shrink-0" />
            <span className="truncate">{hint}</span>
          </p>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={starred ? "Remove star" : "Star this card"}
            aria-pressed={starred}
            onClick={onToggleStar}
            className={cn(cornerButton, "w-10 justify-center px-0")}
          >
            <Star className={cn("size-5", starred && "fill-illo-yellow text-illo-yellow")} />
          </button>
          <button
            type="button"
            aria-label="Read this card aloud"
            onClick={() => onSpeak(second ? `${text}. ${second}` : text)}
            className={cn(cornerButton, "w-10 justify-center px-0")}
          >
            <Volume2 className="size-5" />
          </button>
        </div>
      </div>
      <div className="pointer-events-none relative flex min-h-0 flex-1 flex-col justify-center gap-6 overflow-y-auto px-6 py-4 sm:px-16 lg:px-[90px]">
        <p className={cn("font-light text-foreground", textSize(text))}>{text}</p>
        {second ? (
          <p className={cn("border-t border-secondary-strong pt-6 font-light text-foreground", textSize(second))}>
            {second}
          </p>
        ) : null}
      </div>
      {onFlip ? (
        <div className="pointer-events-none relative flex min-h-[52px] flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-primary-soft px-4 py-2 text-base text-background">
          <span className="hidden size-8 items-center justify-center rounded-full bg-illo-yellow sm:flex">
            <Keyboard className="size-5" />
          </span>
          <span className="mr-4 hidden font-semibold sm:inline">Shortcut</span>
          <span className="hidden sm:inline">Press</span>
          <kbd className="hidden h-7 items-center rounded-md border-2 border-background/70 bg-foreground px-2 font-sans text-sm font-semibold sm:inline-flex">
            Space
          </kbd>
          <span className="hidden sm:inline">or click on the card to flip</span>
          <span className="sm:hidden">Tap the card to flip</span>
        </div>
      ) : null}
    </div>
  );
}

export function Flashcard({
  front,
  back,
  flipped,
  bothSides,
  hint,
  onFlip,
  onShowHint,
  ...controls
}: Controls & {
  front: string;
  back: string;
  flipped: boolean;
  bothSides: boolean;
  hint: string | null;
  onFlip: () => void;
  onShowHint: () => void;
}) {
  return (
    <div className="perspective-[1600px]">
      <div
        className={cn(
          "relative h-[min(62vh,534px)] min-h-[340px] transition-transform duration-300 ease-out transform-3d motion-reduce:transition-none",
          flipped && !bothSides && "rotate-x-180",
        )}
      >
        {bothSides ? (
          <Face text={front} second={back} {...controls} />
        ) : (
          <>
            <Face
              text={front}
              hint={hint}
              hidden={flipped}
              onFlip={onFlip}
              onShowHint={onShowHint}
              {...controls}
            />
            <Face text={back} hidden={!flipped} className="rotate-x-180" onFlip={onFlip} {...controls} />
          </>
        )}
      </div>
    </div>
  );
}
