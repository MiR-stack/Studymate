import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Settings, Shuffle, Undo2, X } from "lucide-react";
import { toast } from "sonner";

import { Flashcard } from "@/components/study/flashcard";
import { ModeMenu } from "@/components/study/mode-menu";
import { OptionsDialog, type StudyOptions } from "@/components/study/options-dialog";
import { Switch } from "@/components/ui/switch";
import {
  answer,
  continueWithLearning,
  hintFor,
  isFinished,
  startSession,
  step,
  toggleShuffle,
  undo,
  type Sorting,
} from "@/lib/study-session";
import { api, type DueCard } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useSubmitAnswers } from "@/lib/progress";
import { recentsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/study/due-review")({
  loader: async () => {
    try {
      // Get all due cards across all sets
      const dueCards = await api.getDueCards();

      if (dueCards.length === 0) {
        throw notFound();
      }

      // Group due cards by set
      const setIds = [...new Set(dueCards.map((card) => card.setId))];

      // Fetch all card details from sets
      const setsData = await Promise.all(
        setIds.map(async (setId) => {
          try {
            const set = await api.getSet(setId);
            return { setId, set };
          } catch (error) {
            console.error(`Failed to load set ${setId}:`, error);
            return null;
          }
        }),
      );

      // Build a combined card list from due cards
      const cards: Array<{
        id: string;
        setId: string;
        term: string;
        definition: string;
        starred?: boolean;
      }> = [];

      setsData.forEach((data) => {
        if (!data) return;
        const { setId, set } = data;
        const dueCardIds = new Set(dueCards.filter((c) => c.setId === setId).map((c) => c.cardId));

        set.cards?.forEach((card) => {
          if (dueCardIds.has(card.id)) {
            cards.push({
              id: card.id,
              setId,
              term: card.term.text || "",
              definition: card.definition.text || "",
              starred: card.starred,
            });
          }
        });
      });

      return {
        title: "Due Review",
        cards,
        dueCount: dueCards.length,
      };
    } catch (error) {
      console.error("Failed to load due cards:", error);
      throw notFound();
    }
  },
  head: () => ({
    meta: [
      { title: "Review Due Cards | Studymate" },
      { name: "description", content: "Review all your due flashcards in one session." },
      { property: "og:title", content: "Review Due Cards | Studymate" },
      { property: "og:description", content: "Review all your due flashcards in one session." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <Message text="Unable to load due cards." />,
  notFoundComponent: () => <Message text="No cards are due for review right now. Great work!" />,
  component: DueReviewPage,
});

function Message({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center text-foreground">
      <p className="text-xl font-semibold">{text}</p>
      <Link to="/home" className={primaryPill}>
        Back to home
      </Link>
    </div>
  );
}

const primaryPill =
  "inline-flex h-12 items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring";
const quietPill =
  "inline-flex h-12 items-center rounded-full bg-secondary px-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring";
const headerIcon =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";
const answerButton =
  "inline-flex h-[60px] w-[94px] items-center justify-center rounded-full bg-secondary transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:hover:bg-secondary";
const smallRound =
  "inline-flex size-[50px] items-center justify-center rounded-full transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function DueReviewPage() {
  const { cards, dueCount } = Route.useLoaderData();
  const allIds = cards.map((card) => card.id);

  const [options, setOptions] = useState<StudyOptions>({
    sorting: "basic",
    starredOnly: false,
    front: "term",
    bothSides: false,
    textToSpeech: false,
  });
  const [lastTracked, setLastTracked] = useState<Exclude<Sorting, "browsing">>("basic");
  const [starred, setStarred] = useState<string[]>([]);
  const [session, setSession] = useState(() => startSession(allIds));
  const [flipped, setFlipped] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  // Progress tracking state
  const [sessionId, setSessionId] = useState<string>();
  const [answerBuffer, setAnswerBuffer] = useState<
    Array<{ cardId: string; correct: boolean; responseMs: number }>
  >([]);
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const submitAnswers = useSubmitAnswers();

  const tracking = options.sorting !== "browsing";
  const finished = isFinished(session);
  const currentId = session.queue[session.position];
  const current = currentId === undefined ? undefined : cards.find((c) => c.id === currentId);
  const front = current ? (options.front === "term" ? current.term : current.definition) : "";
  const back = current ? (options.front === "term" ? current.definition : current.term) : "";
  const total = session.queue.length;

  const showCard = (next: typeof session) => {
    setSession(next);
    setFlipped(false);
    setHintShown(false);
    setAnswerStartTime(Date.now());
  };

  const restart = (starredOnly = options.starredOnly) => {
    showCard(startSession(starredOnly ? allIds.filter((id) => starred.includes(id)) : allIds));
    setSessionId(undefined);
    setAnswerBuffer([]);
  };

  const changeOptions = (patch: Partial<StudyOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
    if (patch.sorting && patch.sorting !== "browsing") setLastTracked(patch.sorting);
    if (patch.starredOnly !== undefined) restart(patch.starredOnly);
    if (patch.front) setFlipped(false);
  };

  const toggleStar = () => {
    if (currentId === undefined) return;
    const next = starred.includes(currentId)
      ? starred.filter((id) => id !== currentId)
      : [...starred, currentId];
    setStarred(next);
    if (next.length === 0) setOptions((prev) => ({ ...prev, starredOnly: false }));
  };

  // Submit answers to backend
  const submitAnswersBatch = async (answers: typeof answerBuffer, useBeacon = false) => {
    if (answers.length === 0) return;

    try {
      // Group answers by setId
      const answersBySet = new Map<string, typeof answerBuffer>();
      answers.forEach((answer) => {
        const card = cards.find((c) => c.id === answer.cardId);
        if (!card) return;

        const setAnswers = answersBySet.get(card.setId) || [];
        setAnswers.push({ ...answer, cardId: card.id });
        answersBySet.set(card.setId, setAnswers);
      });

      // Submit answers for each set
      if (useBeacon && navigator.sendBeacon) {
        // Use sendBeacon for synchronous submission during page unload
        for (const [setId, setAnswers] of answersBySet.entries()) {
          const url = `/api/study/${setId}/answers`;
          const payload = JSON.stringify({
            sessionId,
            answers: setAnswers,
          });

          // sendBeacon requires a Blob for JSON
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon(url, blob);
        }
      } else {
        // Normal async submission
        for (const [setId, setAnswers] of answersBySet.entries()) {
          await submitAnswers.mutateAsync({
            setId,
            sessionId,
            answers: setAnswers,
          });
        }
      }

      setAnswerBuffer([]);
    } catch (error) {
      console.error("Failed to submit answers:", error);
    }
  };

  const recordAnswer = async (cardId: string, correct: boolean) => {
    if (!tracking) return;

    const responseMs = Date.now() - answerStartTime;
    const newAnswer = { cardId, correct, responseMs };
    const newBuffer = [...answerBuffer, newAnswer];

    setAnswerBuffer(newBuffer);

    if (newBuffer.length >= 5 || session.position >= session.queue.length - 1) {
      await submitAnswersBatch(newBuffer);
    }
  };

  const backward = async () => {
    if (finished) return;
    const result = tracking ? "learning" : undefined;
    if (currentId && result) {
      await recordAnswer(currentId, false);
    }
    showCard(tracking ? answer(session, "learning", options.sorting) : step(session, -1));
  };

  const forward = async () => {
    if (finished) return;
    const result = tracking ? "know" : undefined;
    if (currentId && result) {
      await recordAnswer(currentId, true);
    }
    showCard(tracking ? answer(session, "know", options.sorting) : step(session, 1));
  };

  const flip = () => {
    if (!finished && !options.bothSides) setFlipped((value) => !value);
  };

  useEffect(() => {
    if (finished && answerBuffer.length > 0) {
      submitAnswersBatch(answerBuffer);
    }
  }, [finished]);

  // Submit any remaining answers when component unmounts or user navigates away
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (answerBuffer.length > 0) {
        // Use sendBeacon for reliable submission during page unload
        submitAnswersBatch(answerBuffer, true);
      }
    };

    // Handle browser close/refresh
    window.addEventListener("beforeunload", handleBeforeUnload);

    // Handle component unmount (navigation away)
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (answerBuffer.length > 0) {
        // Try to submit synchronously on unmount
        submitAnswersBatch(answerBuffer, true);
      }
    };
  }, [answerBuffer]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (optionsOpen || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest("[data-study-keys='off'], [role='dialog'], [role='menu'], input, textarea")
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (event.type === "keydown" && !event.repeat) flip();
      } else if (event.type === "keydown" && event.key === "ArrowLeft") {
        backward();
      } else if (event.type === "keydown" && event.key === "ArrowRight") {
        forward();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  });

  const spoken = options.bothSides ? `${front}. ${back}` : flipped ? back : front;
  useEffect(() => {
    if (options.textToSpeech && spoken !== "") speak(spoken);
  }, [options.textToSpeech, spoken, session.position]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header data-study-keys="off" className="relative">
        <div className="grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-10">
          <div className="flex min-w-0 justify-start">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-primary">Due Review</span>
            </div>
          </div>
          <div className="min-w-0 text-center text-base leading-7 font-semibold sm:text-lg">
            <p>{total === 0 ? "0 / 0" : `${Math.min(session.position + 1, total)} / ${total}`}</p>
            <h1 className="truncate">{dueCount} cards due</h1>
          </div>
          <div className="flex items-center justify-end gap-2 sm:gap-4">
            <button
              type="button"
              aria-label="Options"
              onClick={() => setOptionsOpen(true)}
              className={headerIcon}
            >
              <Settings className="size-6" />
            </button>
            <Link to="/home" aria-label="Close flashcards" className={headerIcon}>
              <X className="size-6" />
            </Link>
          </div>
        </div>
        <div className="h-0.5 bg-secondary/40">
          <div
            className="h-full bg-primary-soft transition-[width] duration-300"
            style={{
              width: `${total === 0 ? 0 : (Math.min(session.position, total) / total) * 100}%`,
            }}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1110px] px-4 pt-8 pb-16 sm:px-10 sm:pt-12">
        {total === 0 ? (
          <div className="flex flex-col items-center gap-6 py-24 text-center">
            <p className="text-2xl font-bold">No cards are due for review.</p>
            <Link to="/home" className={primaryPill}>
              Back to home
            </Link>
          </div>
        ) : finished || !current ? (
          <div className="flex flex-col items-center gap-8 rounded-2xl bg-secondary px-6 py-16 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              Great job! You've reviewed all due cards.
            </h2>
            {tracking ? (
              <dl className="flex flex-wrap justify-center gap-4 text-lg font-semibold">
                <div className="flex items-center gap-3 rounded-full border border-success px-5 py-2 text-success">
                  <dt>Know</dt>
                  <dd>{session.known.length}</dd>
                </div>
                <div className="flex items-center gap-3 rounded-full border border-warning px-5 py-2 text-warning">
                  <dt>Still learning</dt>
                  <dd>{session.learning.length}</dd>
                </div>
              </dl>
            ) : null}
            <div className="flex flex-wrap justify-center gap-4">
              {tracking && session.learning.length > 0 ? (
                <button
                  type="button"
                  onClick={() => showCard(continueWithLearning(session))}
                  className={primaryPill}
                >
                  Keep reviewing {session.learning.length}{" "}
                  {session.learning.length === 1 ? "card" : "cards"}
                </button>
              ) : null}
              <button type="button" onClick={() => restart()} className={quietPill}>
                Restart Review
              </button>
              <Link to="/home" className={quietPill}>
                Back to home
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div
              className={cn(
                "mb-5 flex items-center justify-between gap-4 text-base font-semibold",
                !tracking && "invisible",
              )}
              aria-hidden={!tracking}
            >
              <p className="flex items-center gap-2.5 text-warning">
                <span
                  data-testid="learning-count"
                  className="inline-flex h-[34px] min-w-[50px] items-center justify-center rounded-full border border-warning px-3 text-lg font-bold"
                >
                  {session.learning.length}
                </span>
                Still learning
              </p>
              <p className="flex items-center gap-2.5 text-success">
                Know
                <span
                  data-testid="know-count"
                  className="inline-flex h-[34px] min-w-[50px] items-center justify-center rounded-full border border-success px-3 text-lg font-bold"
                >
                  {session.known.length}
                </span>
              </p>
            </div>

            <Flashcard
              key={`${session.position}:${currentId ?? ""}:${options.front}`}
              front={front}
              back={back}
              flipped={flipped}
              bothSides={options.bothSides}
              hint={hintShown ? hintFor(back) : null}
              starred={currentId !== undefined && starred.includes(currentId)}
              onFlip={flip}
              onShowHint={() => setHintShown(true)}
              onToggleStar={toggleStar}
              onSpeak={speak}
            />

            <div className="mt-5 grid grid-cols-2 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <div className="order-1 col-span-2 flex justify-center gap-10 sm:order-2 sm:col-span-1">
                <button
                  type="button"
                  aria-label={tracking ? "Still learning" : "Previous card"}
                  disabled={!tracking && session.position === 0}
                  onClick={backward}
                  className={answerButton}
                >
                  {tracking ? (
                    <X className="size-8 text-warning" strokeWidth={2.5} />
                  ) : (
                    <ArrowLeft className="size-7" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={tracking ? "Know" : "Next card"}
                  onClick={forward}
                  className={answerButton}
                >
                  {tracking ? (
                    <Check className="size-8 text-success" strokeWidth={2.5} />
                  ) : (
                    <ArrowRight className="size-7" />
                  )}
                </button>
              </div>
              <label
                data-study-keys="off"
                className="order-2 flex items-center gap-3 text-base font-semibold whitespace-nowrap text-primary-soft sm:order-1 sm:gap-4 sm:text-lg"
              >
                Track progress
                <Switch
                  checked={tracking}
                  className="data-[state=unchecked]:bg-secondary-strong [&>span]:bg-foreground"
                  onCheckedChange={(on) =>
                    changeOptions({ sorting: on ? lastTracked : "browsing" })
                  }
                />
              </label>
              <div className="order-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  aria-label="Undo"
                  disabled={session.history.length === 0}
                  onClick={() => showCard(undo(session))}
                  className={cn(
                    smallRound,
                    "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Undo2 className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label="Shuffle"
                  aria-pressed={session.shuffled}
                  onClick={() => showCard(toggleShuffle(session))}
                  className={cn(
                    smallRound,
                    session.shuffled
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                      : "bg-secondary text-foreground hover:bg-secondary-strong",
                  )}
                >
                  <Shuffle className="size-6" />
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <OptionsDialog
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        options={options}
        starredCount={starred.length}
        onChange={changeOptions}
        onRestart={() => restart()}
      />
    </div>
  );
}
