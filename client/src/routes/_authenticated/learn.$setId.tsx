import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, X } from "lucide-react";

import { RoundSummary } from "@/components/learn/round-summary";
import { ModeMenu } from "@/components/study/mode-menu";
import {
  answerLearn,
  choicesFor,
  learnFinished,
  nextRound,
  roundFinished,
  startLearn,
} from "@/lib/learn-session";
import { loadStudyTarget } from "@/lib/study-sets";
import { cn } from "@/lib/utils";
import { useSubmitLearnAnswer } from "@/lib/progress";
import { api } from "@/lib/api";

export const Route = createFileRoute("/_authenticated/learn/$setId")({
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
    const title = loaderData ? `Learn ${loaderData.title} | Quizlet` : "Learn | Quizlet";
    const description = loaderData
      ? `Learn ${loaderData.title} in short rounds and watch your progress grow.`
      : "Learn your flashcards in short rounds and watch your progress grow.";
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
  errorComponent: () => <Message text="Learn couldn't be loaded." />,
  notFoundComponent: () => <Message text="This flashcard set doesn't exist." />,
  component: LearnPage,
});

const primaryPill =
  "inline-flex h-[50px] items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring";
const quietPill =
  "inline-flex h-[50px] items-center rounded-full bg-secondary px-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring";
const headerIcon =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";
const choice =
  "flex min-h-[72px] w-full items-center rounded-lg border-2 px-5 py-4 text-left text-lg leading-[30px] transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default";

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

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function LearnPage() {
  const { setId } = Route.useParams();
  const { cards, progress = [] } = Route.useLoaderData();

  // Filter to only cards that haven't been mastered (level < 4)
  const getUnmasteredCards = () => {
    if (progress.length === 0) {
      return cards.map((_, index) => String(index));
    }

    const progressByCardId = new Map(progress.map((p) => [p.cardId, p]));
    const unmasteredIds: string[] = [];

    cards.forEach((card, index) => {
      const cardProgress = progressByCardId.get(card.id);

      // Include if: never reviewed OR not yet mastered (level < 4)
      if (!cardProgress || cardProgress.reviewCount === 0 || cardProgress.level < 4) {
        unmasteredIds.push(String(index));
      }
    });

    // If all cards are mastered, include all cards
    return unmasteredIds.length > 0 ? unmasteredIds : cards.map((_, index) => String(index));
  };

  const ids = getUnmasteredCards();

  const [session, setSession] = useState(() => startLearn(ids));
  const [picked, setPicked] = useState<string | null>(null);
  const [starred, setStarred] = useState<string[]>([]);

  // Progress tracking
  const [sessionId, setSessionId] = useState<string>();
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const submitLearnAnswer = useSubmitLearnAnswer();

  const summary = roundFinished(session);
  const finished = learnFinished(session);
  const currentIndex = Number(session.round[session.position]);
  const current = summary ? undefined : cards[currentIndex];
  const roundCorrect = session.round.filter((id) => session.correct.includes(id)).length;

  const heading = finished
    ? "Congratulations, you've learned every term."
    : roundCorrect > 0
      ? "Great job, you're making progress."
      : "Keep going, you'll get there.";

  const moveOn = async () => {
    if (!current || picked === null) return;

    const correct = picked === current.term;
    const responseMs = Date.now() - answerStartTime;

    // Submit answer to backend
    try {
      const result = await submitLearnAnswer.mutateAsync({
        setId,
        cardId: current.id,
        correct,
        sessionId,
        responseMs,
      });

      if (!sessionId) {
        setSessionId(result.sessionId);
      }
    } catch (error) {
      console.error("Failed to submit answer:", error);
      // Continue anyway - we don't want to block user progress
    }

    setSession(answerLearn(session, correct));
    setPicked(null);
    setAnswerStartTime(Date.now()); // Reset timer for next card
    window.scrollTo({ top: 0 });
  };

  // Submit pending answer if user closes page before clicking Continue
  useEffect(() => {
    const handleBeforeUnload = async (e: BeforeUnloadEvent) => {
      if (current && picked !== null) {
        const correct = picked === current.term;
        const responseMs = Date.now() - answerStartTime;

        // Use sendBeacon for synchronous submission
        if (navigator.sendBeacon) {
          const url = `/api/study/${setId}/learn/answer`;
          const payload = JSON.stringify({
            cardId: current.id,
            correct,
            sessionId,
            responseMs,
          });
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon(url, blob);
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      // Also try to submit on unmount (navigation away)
      if (current && picked !== null) {
        const correct = picked === current.term;
        const responseMs = Date.now() - answerStartTime;

        if (navigator.sendBeacon) {
          const url = `/api/study/${setId}/learn/answer`;
          const payload = JSON.stringify({
            cardId: current.id,
            correct,
            sessionId,
            responseMs,
          });
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon(url, blob);
        }
      }
    };
  }, [current, picked, answerStartTime, sessionId, setId]);

  const continueLearning = () => {
    setSession(nextRound(session));
    setAnswerStartTime(Date.now());
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 bg-background">
        <div className="flex h-20 items-center justify-between gap-2 px-2 sm:px-10">
          <ModeMenu current="Learn" setId={setId} />
          <Link
            to="/study/$setId"
            params={{ setId }}
            aria-label="Close learn"
            className={headerIcon}
          >
            <X className="size-6" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1588px] px-4 pt-4 pb-32 sm:px-6 lg:px-24">
        {cards.length === 0 ? (
          <div className="flex flex-col items-center gap-6 py-24 text-center">
            <p className="text-2xl font-bold">This set has no cards to learn yet.</p>
            <Link to="/flashcards" className={primaryPill}>
              Back to your library
            </Link>
          </div>
        ) : current ? (
          <section
            aria-label={`Question ${session.position + 1} of ${session.round.length}`}
            className="relative mx-auto max-w-[1002px] rounded-2xl bg-secondary px-5 pt-10 pb-8 sm:rounded-3xl sm:px-10"
          >
            <p className="absolute top-8 right-5 text-base text-muted-foreground sm:right-8">
              {session.position + 1} of {session.round.length}
            </p>
            <p className="text-base font-semibold">Definition</p>
            <p className="mt-5 text-xl leading-9 sm:text-2xl sm:leading-10">{current.definition}</p>
            <p
              className="mt-8 mb-5 flex items-center gap-2 text-base font-semibold"
              aria-live="polite"
            >
              {picked === null ? (
                "Choose an answer"
              ) : picked === current.term ? (
                <span className="inline-flex items-center gap-2 text-success">
                  <Check className="size-5" strokeWidth={3} /> Nicely done!
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 text-destructive">
                  <X className="size-5" strokeWidth={3} /> Not quite — you'll see this one again
                </span>
              )}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {choicesFor(cards, currentIndex).map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={picked !== null}
                  aria-pressed={picked === option}
                  onClick={() => setPicked(option)}
                  className={cn(
                    choice,
                    picked === null
                      ? "border-secondary-strong hover:border-primary-soft"
                      : option === current.term
                        ? "border-success text-success"
                        : option === picked
                          ? "border-destructive text-destructive"
                          : "border-secondary-strong opacity-60",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            {picked !== null ? (
              <div className="mt-8 flex justify-end">
                <button type="button" autoFocus onClick={moveOn} className={primaryPill}>
                  Continue
                </button>
              </div>
            ) : null}
          </section>
        ) : (
          <RoundSummary
            heading={heading}
            correct={session.correct.length}
            total={session.total}
            terms={session.round.flatMap((id) => {
              const card = cards[Number(id)];
              return card ? [{ id, ...card }] : [];
            })}
            starred={starred}
            onToggleStar={(id) =>
              setStarred((prev) =>
                prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
              )
            }
            onSpeak={speak}
          />
        )}
      </main>

      {cards.length > 0 && summary ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-secondary bg-background">
          <div className="mx-auto flex w-full max-w-[1588px] flex-wrap items-center justify-end gap-4 px-4 py-4 sm:px-6 lg:px-24">
            {finished ? (
              <>
                <Link to="/study/$setId" params={{ setId }} className={quietPill}>
                  Back to flashcards
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const allIds = cards.map((_, index) => String(index));
                    setSession(startLearn(allIds));
                    window.scrollTo({ top: 0 });
                  }}
                  className={primaryPill}
                >
                  Learn again
                </button>
              </>
            ) : (
              <button type="button" onClick={continueLearning} className={primaryPill}>
                Continue
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
