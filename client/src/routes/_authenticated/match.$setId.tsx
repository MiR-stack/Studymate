import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CircleDashed, Crown, Settings, Share, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";

import {
  MatchIcon,
  PartyIllustration,
  ReadyToPlayIllustration,
} from "@/components/match/match-icon";
import { MatchOptionsDialog } from "@/components/match/match-options-dialog";
import { ModeMenu } from "@/components/study/mode-menu";
import {
  bestTime,
  buildBoard,
  formatSeconds,
  isPair,
  matchSeconds,
  type MatchTile,
} from "@/lib/match-game";
import { useStarred } from "@/lib/starred";
import { loadStudyTarget } from "@/lib/study-sets";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/match/$setId")({
  loader: async ({ params }) => {
    const set = await loadStudyTarget(params.setId);
    if (!set) throw notFound();
    return { title: set.title, cards: set.cards };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `Match ${loaderData.title} | Quizlet` : "Match | Quizlet";
    const description = loaderData
      ? `Race the clock to match the terms and definitions in ${loaderData.title}.`
      : "Race the clock to match your terms and definitions.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  errorComponent: () => <Message text="Match couldn't be loaded." />,
  notFoundComponent: () => <Message text="This flashcard set doesn't exist." />,
  component: MatchPage,
});

const primaryPill =
  "inline-flex h-[60px] items-center justify-center gap-3 rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring";
const quietPill =
  "inline-flex h-[60px] items-center justify-center gap-3 rounded-full bg-secondary-strong px-8 text-lg font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";
const headerIcon =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function Message({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center text-foreground">
      <p className="text-xl font-semibold">{text}</p>
      <Link to="/flashcards" className={primaryPill}>
        Back to your library
      </Link>
    </div>
  );
}

type Phase = "start" | "playing" | "done";

function MatchPage() {
  const { setId } = Route.useParams();
  const { title, cards } = Route.useLoaderData();
  const [starred] = useStarred(setId);

  const [phase, setPhase] = useState<Phase>("start");
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [cleared, setCleared] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ ids: string[]; right: boolean } | null>(null);
  const [misses, setMisses] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [previousBest, setPreviousBest] = useState<number | null>(null);
  const [sound, setSound] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);

  const onlyStarred = starredOnly && starred.length > 0;

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
      void audio.current?.close();
    },
    [],
  );

  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const beep = (right: boolean) => {
    if (!sound || !("AudioContext" in window)) return;
    const context = (audio.current ??= new AudioContext());
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = right ? 880 : 200;
    volume.gain.setValueAtTime(0.08, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    tone.connect(volume).connect(context.destination);
    tone.start();
    tone.stop(context.currentTime + 0.2);
  };

  const startGame = (useStarredOnly = onlyStarred) => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
    setTiles(
      buildBoard(cards, Math.random, useStarredOnly ? starred.map((id) => Number(id)) : undefined),
    );
    setSelected(null);
    setCleared([]);
    setFlash(null);
    setMisses(0);
    setResult(null);
    const time = Date.now();
    setStartedAt(time);
    setNow(time);
    setPhase("playing");
  };

  const pick = (tile: MatchTile) => {
    if (flash?.ids.includes(tile.id) || cleared.includes(tile.id)) return;
    if (selected === null) return setSelected(tile.id);
    if (selected === tile.id) return setSelected(null);
    const first = tiles.find((item) => item.id === selected);
    if (!first) return setSelected(tile.id);

    const ids = [first.id, tile.id];
    const right = isPair(first, tile);
    setSelected(null);
    setFlash({ ids, right });
    beep(right);

    if (!right) {
      setMisses((count) => count + 1);
      later(() => setFlash((value) => (value?.ids === ids ? null : value)), 450);
      return;
    }

    const nextCleared = [...cleared, ...ids];
    const seconds =
      nextCleared.length === tiles.length ? matchSeconds(Date.now() - startedAt, misses) : null;
    later(() => {
      setCleared(nextCleared);
      setFlash((value) => (value?.ids === ids ? null : value));
      if (seconds === null) return;
      setResult(seconds);
      setPreviousBest(best);
      setBest(bestTime(best, seconds));
      setPhase("done");
    }, 300);
  };

  const share = async () => {
    if (best === null) return;
    const text = `I matched ${title ?? "my flashcards"} in ${formatSeconds(best)} seconds. Can you beat it?`;
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast("Score copied — paste it anywhere to share");
      }
    } catch {
      // The share sheet was closed, or copying isn't allowed here.
    }
  };

  const clock =
    phase === "done" && result !== null
      ? formatSeconds(result)
      : formatSeconds(matchSeconds(now - startedAt, misses));
  const firstPlace = result !== null && (previousBest === null || result <= previousBest);
  const columns = tiles.length > 6 ? "grid-cols-3 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 bg-background">
        <div className="grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-10">
          <div className="flex min-w-0 justify-start">
            <ModeMenu current="Match" setId={setId} />
          </div>
          <div className="min-w-0 text-center text-base font-semibold sm:text-lg">
            {phase === "start" ? (
              <h1 className="truncate">{title}</h1>
            ) : (
              <>
                <h1 className="sr-only">Match {title}</h1>
                <p
                  data-testid="match-clock"
                  aria-label={`${clock} seconds`}
                  className="tabular-nums"
                >
                  {clock}
                </p>
              </>
            )}
          </div>
          <div className="flex items-center justify-end gap-1 sm:gap-4">
            <button
              type="button"
              aria-label={sound ? "Turn sound off" : "Turn sound on"}
              aria-pressed={sound}
              onClick={() => setSound((value) => !value)}
              className={headerIcon}
            >
              {sound ? <Volume2 className="size-6" /> : <VolumeX className="size-6" />}
            </button>
            <button
              type="button"
              aria-label="Match options"
              onClick={() => setOptionsOpen(true)}
              className={headerIcon}
            >
              <Settings className="size-6" />
            </button>
            <Link
              to="/study/$setId"
              params={{ setId }}
              aria-label="Close match"
              className={headerIcon}
            >
              <X className="size-6" />
            </Link>
          </div>
        </div>
      </header>

      {cards.length < 2 ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-20 text-center">
          <p className="text-2xl font-bold">This set needs at least two cards to play Match.</p>
          <Link to="/flashcards" className={primaryPill}>
            Back to your library
          </Link>
        </main>
      ) : phase === "start" ? (
        <main className="flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-20 text-center">
          <ReadyToPlayIllustration />
          <h2 className="mt-12 text-2xl font-bold sm:text-[28px]">Ready to play?</h2>
          <p className="mt-10 max-w-[400px] text-lg leading-[30px] sm:text-xl">
            Match all the terms with their definitions as fast as you can. Avoid wrong matches, they
            add extra time!
          </p>
          <button
            type="button"
            onClick={() => startGame()}
            className={cn(primaryPill, "mt-10 h-[70px] w-full max-w-[468px]")}
          >
            Start game
          </button>
        </main>
      ) : phase === "playing" ? (
        <main className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col px-3 pt-2 pb-6 sm:px-6 sm:pt-7">
          <ul
            aria-label="Match the terms with their definitions"
            className={cn("grid flex-1 auto-rows-fr gap-2 sm:gap-3", columns)}
          >
            {tiles.map((tile) => {
              const gone = cleared.includes(tile.id);
              const flashing = flash?.ids.includes(tile.id) ? flash.right : null;
              return (
                <li key={tile.id} className="min-h-[96px] min-w-0">
                  {gone ? null : (
                    <button
                      type="button"
                      aria-pressed={selected === tile.id}
                      disabled={flashing !== null}
                      onClick={() => pick(tile)}
                      className={cn(
                        "flex size-full items-center justify-center overflow-hidden rounded-xl border-2 p-2 text-center transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:rounded-2xl sm:p-3",
                        flashing === true
                          ? "border-success bg-success/20"
                          : flashing === false
                            ? "animate-[match-shake_0.35s] border-destructive bg-destructive/20 motion-reduce:animate-none"
                            : selected === tile.id
                              ? "border-primary-soft bg-primary/30"
                              : "border-secondary-strong/50 bg-secondary hover:border-primary-soft",
                      )}
                    >
                      <span className="line-clamp-5 text-xs leading-5 wrap-break-word sm:text-base sm:leading-7 lg:text-2xl lg:leading-[42px]">
                        {tile.text}
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[900px] flex-1 flex-col px-4 pt-6 pb-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <h2 className="max-w-[420px] text-3xl leading-tight font-bold sm:text-[40px] sm:leading-[50px]">
              {firstPlace
                ? "Congratulations! You got first place."
                : "Nice work! Can you beat your best time?"}
            </h2>
            <div className="hidden sm:block">
              <PartyIllustration />
            </div>
          </div>
          <p className="mt-10 text-lg font-semibold sm:text-xl">
            Your best time:{" "}
            <span data-testid="match-best">{best === null ? "" : formatSeconds(best)}</span> seconds
          </p>
          {firstPlace || result === null ? null : (
            <p className="mt-2 text-base text-muted-foreground">
              This game: {formatSeconds(result)} seconds
            </p>
          )}

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <h3 className="text-lg font-semibold sm:text-xl">The top 10</h3>
            <button
              type="button"
              onClick={share}
              className="inline-flex h-10 items-center gap-3 rounded-lg px-2 text-base font-semibold text-primary-soft outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
            >
              <Share className="size-6" />
              Share your score
            </button>
          </div>
          <ol className="mt-4">
            <li className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-4 rounded-lg border-2 border-illo-rose bg-secondary px-5 py-4 text-base font-semibold">
              <Crown
                aria-label="First place"
                className="size-7 fill-illo-yellow text-illo-yellow"
              />
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary-strong text-sm font-bold">
                H
              </span>
              <span className="truncate">You</span>
              <span className="tabular-nums">
                {best === null ? "" : formatSeconds(best)} seconds
              </span>
            </li>
          </ol>

          <div className="mt-auto flex flex-wrap justify-center gap-5 pt-14">
            <button type="button" onClick={() => startGame()} className={quietPill}>
              <MatchIcon className="size-7" />
              Play again
            </button>
            <Link to="/learn/$setId" params={{ setId }} className={primaryPill}>
              <CircleDashed className="size-7" strokeWidth={3} />
              Practice with questions
            </Link>
          </div>
        </main>
      )}

      <MatchOptionsDialog
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        starredOnly={onlyStarred}
        starredCount={starred.length}
        onStarredOnlyChange={(value) => {
          setStarredOnly(value);
          // The board changes with the terms in play, so a game under way starts over.
          if (phase === "playing") startGame(value);
        }}
      />
    </div>
  );
}
