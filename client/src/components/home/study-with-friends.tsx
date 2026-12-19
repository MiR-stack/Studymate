import { EllipsisVertical, Speech, UserRound } from "lucide-react";

import { cn } from "@/lib/utils";

const friends = [
  { emoji: "🐰", tone: "bg-illo-pink", progress: 64 },
  { emoji: "🦊", tone: "bg-illo-rose", progress: 24 },
  { emoji: "🦆", tone: "bg-illo-teal", progress: 86 },
  { emoji: "🐼", tone: "bg-illo-yellow", progress: 48 },
];

const confetti = [
  "top-1 left-[20%] h-2 w-6 rotate-[-30deg] bg-illo-yellow",
  "top-5 left-[32%] h-2 w-5 rotate-[25deg] bg-illo-green",
  "top-3 left-[44%] h-5 w-3 rotate-[30deg] bg-illo-rose",
  "top-2 left-[58%] h-2 w-7 rotate-[-8deg] bg-primary",
  "top-3 left-[75%] h-6 w-2 rotate-[15deg] bg-illo-green",
  "top-6 right-4 h-3 w-5 rotate-[30deg] bg-illo-rose",
  "top-[72px] right-0 h-4 w-6 rotate-[-20deg] bg-primary",
  "top-[150px] -right-1 h-2 w-6 rotate-[40deg] bg-illo-yellow",
];

function LeaderboardArtwork() {
  return (
    <div
      aria-hidden
      className="relative h-56 overflow-hidden rounded-2xl bg-illo-pink md:h-full md:min-h-[270px]"
    >
      {confetti.map((piece) => (
        <span key={piece} className={cn("absolute rounded-[3px]", piece)} />
      ))}
      <div className="absolute top-9 left-[6%] h-[130%] w-[92%] -rotate-[5deg] rounded-[28px] bg-illo-sheet px-6 pt-6">
        <div className="-mx-3 flex items-center gap-3 rounded-full bg-primary-foreground px-3 py-2.5 shadow-[0_0_24px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-hover text-primary-foreground">
            <UserRound className="size-5" />
          </span>
          <span className="h-3.5 flex-1 overflow-hidden rounded-full bg-illo-track">
            <span className="block h-full w-[80%] rounded-full bg-illo-green" />
          </span>
        </div>
        <ul className="mt-4 space-y-3.5 pl-1">
          {friends.map((friend) => (
            <li key={friend.emoji} className="flex items-center gap-4">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-sm",
                  friend.tone,
                )}
              >
                {friend.emoji}
              </span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-illo-track">
                <span
                  className="block h-full rounded-full bg-info"
                  style={{ width: `${friend.progress}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function StudyWithFriends() {
  return (
    <div className="grid gap-6 rounded-[20px] border-2 border-border/60 bg-card p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,370px)]">
      <div className="flex flex-col">
        <div className="flex items-start justify-between">
          <Speech className="size-10 text-card-foreground" strokeWidth={1.75} />
          <button
            type="button"
            aria-label="More options"
            className="inline-flex size-9 items-center justify-center rounded-full text-card-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <EllipsisVertical className="size-5" />
          </button>
        </div>
        <h3 className="mt-4 text-xl leading-7 font-bold text-card-foreground">
          You can now study with friends!
        </h3>
        <p className="mt-2 text-base leading-6 text-foreground/85">
          Invite your friends to any activity and share your progress and results with each other!
        </p>
        <button
          type="button"
          className="mt-8 inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring md:mt-auto"
        >
          Start studying with friends
        </button>
      </div>
      <LeaderboardArtwork />
    </div>
  );
}
