import { Check, Play, RotateCcw, RotateCw } from "lucide-react";

import { cn } from "@/lib/utils";

const frame = "relative h-56 overflow-hidden rounded-2xl md:h-full md:min-h-[236px]";

type ArtProps = { className?: string };

export function PodcastArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-linear-to-br from-primary via-primary to-illo-teal", className)}>
      <div className="absolute top-8 left-[14%] h-[130%] w-[72%] rounded-[28px] bg-illo-deep p-6 shadow-xl">
        <div className="flex items-center gap-4">
          <span className="size-12 shrink-0 rounded-lg bg-illo-rose" />
          <div className="flex-1 space-y-2">
            <span className="block h-2 rounded-full bg-primary-soft/70" />
            <span className="block h-2 w-2/3 rounded-full bg-primary-soft/40" />
          </div>
        </div>
        <div className="mt-5 h-1.5 rounded-full bg-primary-soft/30">
          <span className="block h-full w-3/4 rounded-full bg-primary-soft" />
        </div>
        <div className="mt-5 flex items-center justify-center gap-6 text-primary-soft">
          <RotateCcw className="size-5" />
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Play className="size-5 fill-current" />
          </span>
          <RotateCw className="size-5" />
        </div>
      </div>
    </div>
  );
}

export function MatchArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-illo-sky", className)}>
      <div className="absolute -inset-8 grid -rotate-[8deg] grid-cols-4 grid-rows-3 gap-3">
        {Array.from({ length: 12 }, (_, index) => {
          const matched = index === 5 || index === 10;
          return (
            <span
              key={index}
              className={cn(
                "relative flex items-center justify-center rounded-xl bg-illo-sheet text-4xl",
                matched && "border-4 border-illo-green",
              )}
            >
              {matched ? (
                <Check className="absolute top-1 right-1 size-5 text-illo-green" strokeWidth={3} />
              ) : null}
              {index === 5 ? "🪐" : null}
              {index === 10 ? <span className="h-3 w-12 rounded-full bg-illo-green" /> : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function BlastArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-background", className)}>
      <span className="absolute -top-6 right-[18%] size-16 rounded-full bg-illo-deep/70" />
      <span className="absolute -bottom-8 left-[24%] size-24 rounded-full bg-illo-deep/70" />
      <span className="absolute top-[38%] -left-6 size-14 rounded-full bg-illo-deep/70" />
      <span className="absolute top-[42%] left-[28%] h-2.5 w-[44%] rotate-[18deg] rounded-full bg-primary-soft" />
      <span className="absolute top-[10%] left-[8%] size-28 rounded-full bg-illo-deep ring-2 ring-info/70" />
      <span className="absolute right-[6%] bottom-[8%] flex size-32 items-center justify-center rounded-full bg-illo-orange text-4xl ring-8 ring-warning/50">
        <span className="flex size-16 items-center justify-center rounded-full bg-illo-yellow">🌍</span>
      </span>
    </div>
  );
}

const cardFaces = [
  { emoji: "🧪", tilt: "-rotate-6 left-[6%]" },
  { emoji: "🌍", tilt: "left-[35%] top-5" },
  { emoji: "🗿", tilt: "rotate-6 right-[6%]" },
];

export function FlashcardsArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-illo-pink", className)}>
      {cardFaces.map((face) => (
        <div
          key={face.emoji}
          className={cn(
            "absolute top-7 flex h-[78%] w-[30%] flex-col items-center rounded-xl bg-illo-sheet pt-6 text-4xl shadow-lg",
            face.tilt,
          )}
        >
          {face.emoji}
          <span className="mt-auto mb-2 h-2 w-3/5 rounded-full bg-illo-track" />
          <span className="mb-5 h-2 w-2/5 rounded-full bg-illo-track" />
        </div>
      ))}
    </div>
  );
}

const board = [
  "bg-illo-green", "bg-illo-track", "bg-illo-track", "bg-illo-track",
  "bg-illo-track", "bg-illo-track", "bg-illo-track", "bg-illo-pink",
  "bg-destructive", "bg-illo-track", "bg-illo-pink", "bg-illo-pink",
  "bg-destructive", "bg-illo-track", "bg-illo-track", "bg-illo-pink",
];

function Piece({ cells, tone, className }: { cells: number[]; tone: string; className: string }) {
  return (
    <div className={cn("absolute grid grid-cols-3 gap-0.5", className)}>
      {Array.from({ length: 6 }, (_, index) => (
        <span
          key={index}
          className={cn("size-7 rounded-md", cells.includes(index) ? tone : "bg-transparent")}
        />
      ))}
    </div>
  );
}

export function BlocksArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-background", className)}>
      <div className="absolute -top-4 -left-4 grid -rotate-[8deg] grid-cols-4 gap-1 rounded-xl bg-illo-track/40 p-1.5">
        {board.map((tone, index) => (
          <span key={index} className={cn("size-11 rounded-md", tone)} />
        ))}
      </div>
      <Piece cells={[0, 1, 4, 5]} tone="bg-destructive" className="top-4 right-[10%] rotate-12" />
      <Piece cells={[1, 3, 4]} tone="bg-info" className="right-[30%] bottom-5 -rotate-6" />
      <Piece cells={[0, 1, 2, 5]} tone="bg-illo-violet" className="right-[2%] bottom-3 rotate-[24deg]" />
    </div>
  );
}

export function CreateArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-illo-sky", className)}>
      <div className="absolute top-6 left-[10%] h-[120%] w-[42%] -rotate-6 space-y-3 rounded-lg border-l-4 border-illo-rose bg-illo-sheet px-5 pt-8 shadow-lg">
        {["w-full", "w-4/5", "w-full", "w-3/5", "w-11/12", "w-2/3"].map((width, index) => (
          <span key={index} className={cn("block h-1.5 rounded-full bg-illo-deep/70", width)} />
        ))}
      </div>
      <div className="absolute top-12 right-[8%] flex h-[110%] w-[40%] rotate-6 items-start justify-center rounded-xl bg-primary-foreground pt-14 shadow-xl">
        <span className="relative size-16 rounded-full bg-illo-rose">
          <span className="absolute top-1/2 -left-4 h-2 w-24 -translate-y-1/2 -rotate-12 rounded-full border-2 border-illo-pink" />
        </span>
      </div>
    </div>
  );
}

export function LearnArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-primary-soft", className)}>
      <div className="absolute -inset-6 grid -rotate-6 grid-cols-2 grid-rows-2 gap-4">
        <span className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-illo-sheet text-5xl shadow-md">
          🇳🇴
          <span className="h-5 w-16 rounded-md bg-primary" />
        </span>
        <span className="space-y-3 rounded-2xl bg-illo-sheet p-6 shadow-md">
          <span className="block h-2.5 w-4/5 rounded-full bg-illo-track" />
          <span className="block h-2.5 w-3/5 rounded-full bg-illo-track" />
        </span>
        <span className="flex items-center justify-center rounded-2xl bg-illo-sheet text-5xl shadow-md">🦋</span>
        <span className="space-y-3 rounded-2xl bg-illo-sheet p-6 shadow-md">
          <span className="block h-2.5 w-3/4 rounded-full bg-illo-track" />
          <span className="block h-2.5 w-1/2 rounded-full bg-illo-green" />
        </span>
      </div>
    </div>
  );
}

export function TestArt({ className }: ArtProps) {
  return (
    <div aria-hidden className={cn(frame, "bg-illo-yellow", className)}>
      <div className="absolute top-7 left-[18%] h-[120%] w-[64%] rotate-3 space-y-4 rounded-xl bg-illo-sheet p-6 shadow-xl">
        {["w-4/5", "w-3/5", "w-2/3", "w-1/2"].map((width, index) => (
          <div key={index} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full",
                index === 2 ? "bg-illo-track" : "bg-illo-green",
              )}
            >
              {index === 2 ? null : <Check className="size-4 text-illo-deep" strokeWidth={3} />}
            </span>
            <span className={cn("h-2.5 rounded-full bg-illo-track", width)} />
          </div>
        ))}
      </div>
    </div>
  );
}
