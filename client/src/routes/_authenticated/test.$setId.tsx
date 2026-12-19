import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { List, Settings, X } from "lucide-react";

import { ModeMenu } from "@/components/study/mode-menu";
import { QuestionList } from "@/components/test/question-list";
import { TestQuestion } from "@/components/test/test-question";
import { TestResults } from "@/components/test/test-results";
import { TestSetupDialog } from "@/components/test/test-setup-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { loadStudyTarget } from "@/lib/study-sets";
import {
  buildTest,
  countCorrect,
  seededRandom,
  skippedQuestions,
  type TestConfig,
  type TestResponse,
} from "@/lib/test-builder";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/test/$setId")({
  loader: async ({ params }) => {
    const set = await loadStudyTarget(params.setId);
    if (!set) throw notFound();
    return { title: set.title, cards: set.cards };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} test | Quizlet` : "Test | Quizlet";
    const description = loaderData
      ? `Take a practice test on ${loaderData.title} and see your score.`
      : "Take a practice test on your flashcards and see your score.";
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
  errorComponent: () => <Message text="This test couldn't be loaded." />,
  notFoundComponent: () => <Message text="This flashcard set doesn't exist." />,
  component: TestPage,
});

const primaryPill =
  "inline-flex h-[50px] items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring";
const quietPill =
  "inline-flex h-[50px] items-center rounded-full bg-secondary px-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring";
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

function ReadyIllustration() {
  return (
    <svg viewBox="0 0 210 70" fill="none" aria-hidden="true" className="h-[70px] w-[210px]">
      <path
        d="M4 52c8-4 18-12 22-14 3 0-4 14 0 14 6 0 18-22 24-22 4 0-6 20-1 20 6 0 14-12 20-14m66-6c6-6 12-14 16-12 3 2-6 16-2 16 5 0 12-18 18-18 4 0-4 16 0 16 5 0 10-14 18-16 6-1 2 10 2 16"
        className="stroke-foreground"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="80" y="8" width="46" height="56" rx="7" className="fill-illo-pink" />
      <path
        d="M88 22l3 3 5-6M88 35l3 3 5-6M102 22h16M102 35h10"
        className="stroke-illo-deep"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M103 52l28-30 7 7-28 30-9 3Z" className="fill-primary" />
    </svg>
  );
}

const scrollToId = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

function TestPage() {
  const { setId } = Route.useParams();
  const { title, cards } = Route.useLoaderData();
  const max = cards?.length ?? 0;

  const [config, setConfig] = useState<TestConfig>({
    count: Math.min(20, Math.max(max, 1)),
    answerWith: "both",
    types: { trueFalse: false, multipleChoice: true, matching: false, written: false },
  });
  // A fixed first seed keeps the server and browser on the same questions; each new test reseeds.
  const [seed, setSeed] = useState(1);
  const [responses, setResponses] = useState<TestResponse[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [setupOpen, setSetupOpen] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  const [skippedOpen, setSkippedOpen] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);

  // The clock starts in the browser, so the server and browser render the same page.
  useEffect(() => setStartedAt((prev) => prev ?? Date.now()), []);

  const questions = useMemo(
    () => buildTest(cards ?? [], config, seededRandom(seed)),
    [cards, config, seed],
  );
  const total = questions.length;
  const skipped = skippedQuestions(questions, responses);
  const answered = total - skipped.length;
  const correct = countCorrect(questions, responses);

  const respond = (index: number, response: TestResponse) => {
    setResponses((prev) => {
      const next = [...prev];
      next[index] = response;
      return next;
    });
    const type = questions[index]?.type;
    if (response && (type === "trueFalse" || type === "multipleChoice")) {
      scrollToId(index + 1 < total ? `question-${index + 2}` : "submit-test");
    }
  };

  const start = (next: TestConfig) => {
    setConfig(next);
    setSeed(Date.now());
    setResponses([]);
    setSubmitted(false);
    setStartedAt(Date.now());
    setSeconds(null);
    setSetupOpen(false);
    window.scrollTo({ top: 0 });
  };

  const submit = () => {
    setSkippedOpen(false);
    setSeconds(startedAt === null ? null : (Date.now() - startedAt) / 1000);
    setSubmitted(true);
    window.scrollTo({ top: 0 });
  };

  const openQuestion = (index: number) => {
    // On narrow screens the list covers the questions, so it steps aside.
    if (!window.matchMedia("(min-width: 80rem)").matches) setListOpen(false);
    scrollToId(`question-${index + 1}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 bg-background print:static">
        <div className="grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-10">
          <div className="flex min-w-0 justify-start">
            <ModeMenu current="Test" setId={setId} />
          </div>
          <div className="min-w-0 text-center text-base leading-7 font-semibold sm:text-lg">
            <p data-testid="answered-count">
              {answered} / {total}
            </p>
            <h1 className="truncate text-muted-foreground">{title}</h1>
          </div>
          <div className="flex items-center justify-end gap-2 sm:gap-4 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden h-[50px] items-center rounded-full bg-secondary/70 px-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
            >
              Print test
            </button>
            <button
              type="button"
              aria-label="Test options"
              onClick={() => setSetupOpen(true)}
              className={headerIcon}
            >
              <Settings className="size-6" />
            </button>
            <Link
              to="/study/$setId"
              params={{ setId }}
              aria-label="Close test"
              className={headerIcon}
            >
              <X className="size-6" />
            </Link>
          </div>
        </div>
        <div className="h-0.5 bg-secondary/40">
          <div
            className="h-full bg-primary transition-[width] duration-300"
            style={{ width: `${total === 0 ? 0 : (answered / total) * 100}%` }}
          />
        </div>
      </header>

      {total > 0 ? (
        listOpen ? (
          <QuestionList
            questions={questions}
            responses={responses}
            submitted={submitted}
            onSelect={openQuestion}
            onHide={() => setListOpen(false)}
          />
        ) : (
          <button
            type="button"
            aria-label="Show question list"
            onClick={() => setListOpen(true)}
            className="mt-4 ml-4 inline-flex size-[50px] items-center justify-center rounded-full bg-secondary/50 text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring xl:fixed xl:top-[120px] xl:left-[30px] xl:z-20 xl:m-0 print:hidden"
          >
            <List className="size-6" />
          </button>
        )
      ) : null}

      <div className={cn(listOpen && total > 0 && "xl:max-2xl:pl-60")}>
        <main className="mx-auto w-full max-w-[1002px] px-4 pt-4 pb-20 xl:pt-2">
          {total === 0 ? (
            <div className="flex flex-col items-center gap-6 py-24 text-center">
              <p className="text-2xl font-bold">This set has no cards to test yet.</p>
              <Link to="/flashcards" className={primaryPill}>
                Back to your library
              </Link>
            </div>
          ) : (
            <>
              {submitted ? (
                <div className="mb-5 pt-6">
                  <TestResults
                    setId={setId}
                    correct={correct}
                    total={total}
                    seconds={seconds}
                    onNewTest={() => setSetupOpen(true)}
                  />
                  <hr className="mt-12 border-secondary" />
                  <h2 className="mt-9 text-lg font-semibold text-muted-foreground">Your answers</h2>
                </div>
              ) : null}

              <div className="space-y-10">
                {questions.map((question, index) => (
                  <TestQuestion
                    key={`${seed}:${index}`}
                    question={question}
                    index={index}
                    total={total}
                    response={responses[index]}
                    submitted={submitted}
                    onRespond={(response) => respond(index, response)}
                  />
                ))}
              </div>

              {submitted ? null : (
                <div
                  id="submit-test"
                  className="flex scroll-mt-[100px] flex-col items-center pt-20 text-center print:hidden"
                >
                  <ReadyIllustration />
                  <h2 className="mt-12 text-2xl font-bold sm:text-[28px]">
                    All done! Ready to submit your test?
                  </h2>
                  <button
                    type="button"
                    onClick={() => (skipped.length > 0 ? setSkippedOpen(true) : submit())}
                    className="mt-10 inline-flex h-[70px] items-center rounded-full bg-primary px-10 text-xl font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Submit test
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {max > 0 ? (
        <TestSetupDialog
          open={setupOpen}
          onOpenChange={setSetupOpen}
          title={title ?? ""}
          max={max}
          config={config}
          onStart={start}
        />
      ) : null}

      <Dialog open={skippedOpen} onOpenChange={setSkippedOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[1000px] gap-0 rounded-3xl border-0 bg-card p-0 text-center shadow-2xl sm:rounded-3xl [&>button]:hidden">
          <div className="px-6 pt-14 pb-14 sm:px-10">
            <DialogTitle className="text-3xl leading-tight font-bold text-card-foreground sm:text-[40px]">
              It looks like you skipped some questions
            </DialogTitle>
            <DialogDescription className="mt-6 text-lg text-card-foreground sm:text-2xl">
              Do you want to review the skipped questions, or submit the test now?
            </DialogDescription>
          </div>
          <div className="flex flex-wrap justify-center gap-5 border-t-2 border-secondary/60 px-6 py-10">
            <button
              type="button"
              onClick={() => {
                setSkippedOpen(false);
                const first = skipped[0];
                // Wait for the window to close and hand focus back before scrolling.
                if (first !== undefined)
                  window.setTimeout(() => scrollToId(`question-${first + 1}`), 150);
              }}
              className={quietPill}
            >
              Review skipped questions
            </button>
            <button type="button" onClick={submit} className={primaryPill}>
              Submit test
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
