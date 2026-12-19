import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, RefreshCw } from "lucide-react";

import { TestIcon } from "@/components/test/test-icon";
import { progressPercent } from "@/lib/learn-session";
import { formatDuration } from "@/lib/test-builder";

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function headingFor(percent: number) {
  if (percent === 100) return "Perfect score! You've nailed these terms.";
  if (percent >= 80) return "You're doing brilliantly! Keep it up.";
  if (percent >= 50) return "Great job, you're making progress.";
  return "Time to practice your missed terms.";
}

const stepCard =
  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border-2 border-secondary bg-card/50 px-5 py-5 text-left transition-colors outline-hidden hover:border-primary-soft focus-visible:ring-2 focus-visible:ring-ring";

function StepBody({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary-soft">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-base leading-6 font-semibold text-primary-soft">{title}</span>
        <span className="mt-1 block text-sm leading-5 text-muted-foreground">{text}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </>
  );
}

export function TestResults({
  setId,
  correct,
  total,
  seconds,
  onNewTest,
}: {
  setId: string;
  correct: number;
  total: number;
  /** How long the test took, or null when it wasn't timed. */
  seconds: number | null;
  onNewTest: () => void;
}) {
  const incorrect = total - correct;
  const percent = progressPercent(correct, total);
  const arc = total === 0 ? 0 : (correct / total) * CIRCUMFERENCE;

  return (
    <div>
      <h1 className="text-3xl leading-tight font-bold sm:text-[40px]">{headingFor(percent)}</h1>

      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-14">
        <section aria-label="Your score">
          <h2 className="text-lg font-semibold text-muted-foreground">
            {seconds === null ? "Your score" : `Your time: ${formatDuration(seconds)}`}
          </h2>
          <div className="mt-5 flex items-center gap-8">
            <div className="relative size-[120px] shrink-0">
              <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  fill="none"
                  strokeWidth="12"
                  className={incorrect > 0 ? "stroke-warning" : "stroke-success"}
                />
                {correct > 0 ? (
                  <circle
                    cx="50"
                    cy="50"
                    r={RADIUS}
                    fill="none"
                    strokeWidth="12"
                    strokeLinecap={incorrect > 0 ? "round" : "butt"}
                    strokeDasharray={`${arc} ${CIRCUMFERENCE}`}
                    className="stroke-success"
                  />
                ) : null}
              </svg>
              <p
                data-testid="test-percent"
                className="absolute inset-0 flex items-center justify-center text-2xl font-bold"
              >
                {percent}%
              </p>
            </div>
            <dl className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-4 text-lg font-semibold">
              <dt className="text-success">Correct</dt>
              <dd
                data-testid="test-correct"
                className="min-w-11 rounded-full border-2 border-success px-3 py-0.5 text-center text-success"
              >
                {correct}
              </dd>
              <dt className="text-warning">Incorrect</dt>
              <dd
                data-testid="test-incorrect"
                className="min-w-11 rounded-full border-2 border-warning px-3 py-0.5 text-center text-warning"
              >
                {incorrect}
              </dd>
            </dl>
          </div>
        </section>

        <section aria-label="Next steps" className="print:hidden">
          <h2 className="text-lg font-semibold text-muted-foreground">Next steps</h2>
          <div className="mt-5 space-y-4">
            <Link to="/learn/$setId" params={{ setId }} className={stepCard}>
              <StepBody
                icon={<RefreshCw className="size-6" />}
                title={incorrect > 0 ? "Practice terms in Learn" : "Keep practicing in Learn"}
                text={
                  incorrect > 0
                    ? "Practice your missed terms in Learn until you get them right."
                    : "Go over these terms in Learn so they stick."
                }
              />
            </Link>
            <button type="button" onClick={onNewTest} className={stepCard}>
              <StepBody
                icon={<TestIcon className="size-6" />}
                title="Take a new test"
                text="Take another test to boost your confidence."
              />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
