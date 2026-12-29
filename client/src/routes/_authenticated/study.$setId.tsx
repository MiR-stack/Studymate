import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDashed,
  Settings,
  Shuffle,
  Undo2,
  X,
} from "lucide-react";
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
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { useStarred } from "@/lib/starred";
import { studyTargetQuery } from "@/lib/queries";
import { loadStudyTarget } from "@/lib/study-sets";
import { cn } from "@/lib/utils";
import { useSubmitAnswers } from "@/lib/progress";

export const Route = createFileRoute("/_authenticated/study/$setId")({
  loader: async ({ params }) => {
    const set = await loadStudyTarget(params.setId);
    if (!set) throw notFound();

    // Fetch progress to resume from where user left off
    try {
      const progress = await api.getSetProgress(params.setId);
      return { title: set.title, cards: set.cards, progress };
    } catch (error) {
      console.error("Failed to load progress:", error);
      return { title: set.title, cards: set.cards, progress: [] };
    }
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} flashcards | Quizlet` : "Flashcards | Quizlet";
    const description = loaderData
      ? `Study the ${loaderData.title} flashcards: flip each card and sort what you know.`
      : "Study flashcards: flip each card and sort what you know.";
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
  errorComponent: () => <Message text="These flashcards couldn't be loaded." />,
  notFoundComponent: () => <Message text="This flashcard set doesn't exist." />,
  component: StudyPage,
});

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

function StudyPage() {
  const { setId } = Route.useParams();
  const { cards, progress = [] } = Route.useLoaderData();
  const allIds = cards.map((_, index) => String(index));

  // Filter cards based on progress - prioritize new and due cards
  const getResumeCards = () => {
    if (progress.length === 0) return allIds;

    const now = Date.now();
    const progressByCardId = new Map(progress.map((p, idx) => [p.cardId, { ...p, index: idx }]));

    // Categorize cards
    const newCards: string[] = [];
    const dueCards: string[] = [];
    const learningCards: string[] = [];

    allIds.forEach((id) => {
      const cardProgress = progressByCardId.get(cards[Number(id)]?.id);

      if (!cardProgress || cardProgress.reviewCount === 0) {
        newCards.push(id); // Never reviewed
      } else if (cardProgress.dueAt && cardProgress.dueAt <= now) {
        dueCards.push(id); // Due for review
      } else {
        learningCards.push(id); // Learning but not due yet
      }
    });

    // Priority: due cards first, then new cards, then learning cards
    return [...dueCards, ...newCards, ...learningCards];
  };

  const [options, setOptions] = useState<StudyOptions>({
    sorting: "basic",
    starredOnly: false,
    front: "term",
    bothSides: false,
    textToSpeech: false,
  });
  const [lastTracked, setLastTracked] = useState<Exclude<Sorting, "browsing">>("basic");
  const [starred, setStarred] = useStarred(setId);
  const [session, setSession] = useState(() => startSession(getResumeCards()));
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
  const current = currentId === undefined ? undefined : cards[Number(currentId)];
  const front = current ? (options.front === "term" ? current.term : current.definition) : "";
  const back = current ? (options.front === "term" ? current.definition : current.term) : "";
  const total = session.queue.length;

  const showCard = (next: typeof session) => {
    setSession(next);
    setFlipped(false);
    setHintShown(false);
    setAnswerStartTime(Date.now()); // Reset timer for new card
  };

  const restart = (starredOnly = options.starredOnly) => {
    const resumeCards = getResumeCards();
    showCard(
      startSession(starredOnly ? resumeCards.filter((id) => starred.includes(id)) : resumeCards),
    );
    // Reset session tracking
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
      const payload = {
        setId,
        sessionId,
        answers: answers.map((a) => ({
          cardId: cards[Number(a.cardId)]?.id || a.cardId,
          correct: a.correct,
          responseMs: a.responseMs,
        })),
      };

      if (useBeacon && navigator.sendBeacon) {
        // Use sendBeacon for synchronous submission during page unload
        // Must use full API URL and include auth token in the request body
        // since sendBeacon doesn't send Authorization headers
        const url = api.url("/api/study/answers");
        const token = getToken();

        const beaconPayload = {
          ...payload,
          _token: token, // Send token in body for server-side auth
        };

        const blob = new Blob([JSON.stringify(beaconPayload)], { type: "application/json" });
        const sent = navigator.sendBeacon(url, blob);
        if (!sent) {
          console.warn("sendBeacon failed, data may be lost");
        }
      } else {
        // Normal async submission
        const result = await submitAnswers.mutateAsync(payload);

        if (!sessionId) {
          setSessionId(result.sessionId);
        }
      }

      setAnswerBuffer([]);
    } catch (error) {
      console.error("Failed to submit answers:", error);
      // Keep answers in buffer to retry later
    }
  };

  const recordAnswer = async (cardId: string, correct: boolean) => {
    if (!tracking) return; // Only record if tracking is enabled

    const responseMs = Date.now() - answerStartTime;
    const newAnswer = { cardId, correct, responseMs };
    const newBuffer = [...answerBuffer, newAnswer];

    setAnswerBuffer(newBuffer);
    // Submit batch every 5 answers or when session finishes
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

  // Submit any remaining answers when session finishes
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
        // Also stops Space from pressing whichever button was clicked last.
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
            <ModeMenu current="Flashcards" setId={setId} />
          </div>
          <div className="min-w-0 text-center text-base leading-7 font-semibold sm:text-lg">
            <p>{total === 0 ? "0 / 0" : `${Math.min(session.position + 1, total)} / ${total}`}</p>
            <h1 className="truncate">{}</h1>
          </div>
          <div className="flex items-center justify-end gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => toast("Turning cards into questions isn't available yet")}
              className="hidden h-[50px] items-center gap-3 rounded-full bg-secondary/70 px-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
            >
              <CircleDashed className="size-4 text-primary" strokeWidth={3} />
              Turn these into questions
            </button>
            <button
              type="button"
              aria-label="Options"
              onClick={() => setOptionsOpen(true)}
              className={headerIcon}
            >
              <Settings className="size-6" />
            </button>
            <Link to="/flashcards" aria-label="Close flashcards" className={headerIcon}>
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
            <p className="text-2xl font-bold">
              {options.starredOnly ? "No starred cards to study." : "This set has no cards yet."}
            </p>
            <Link to="/flashcards" className={primaryPill}>
              Back to your library
            </Link>
          </div>
        ) : finished || !current ? (
          <div className="flex flex-col items-center gap-8 rounded-2xl bg-secondary px-6 py-16 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              Way to go! You've reviewed all the cards.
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
                  {session.learning.length === 1 ? "term" : "terms"}
                </button>
              ) : null}
              <button type="button" onClick={() => restart()} className={quietPill}>
                Restart Flashcards
              </button>
              <Link to="/flashcards" className={quietPill}>
                Back to your library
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
