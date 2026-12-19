import { useState } from "react";

import type { FeedQuestion } from "@/lib/home-feed";
import { cn } from "@/lib/utils";

/** A short multiple-choice round shown inline on the home page. */
export function LearnQuestions({ questions }: { questions: FeedQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const question = questions[index];

  const restart = () => {
    setIndex(0);
    setPicked(null);
    setRight(0);
  };

  if (!question) {
    return (
      <div className="flex min-h-[236px] flex-col items-center justify-center rounded-[20px] border-2 border-border/60 bg-card p-6 text-center">
        <p className="text-xl leading-7 font-bold text-card-foreground">
          You got {right} of {questions.length} right
        </p>
        <button
          type="button"
          onClick={restart}
          className="mt-5 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
        >
          Start over
        </button>
      </div>
    );
  }

  const answered = picked !== null;
  const last = index === questions.length - 1;

  return (
    <div className="rounded-[20px] border-2 border-border/60 bg-card p-5 sm:p-6">
      <p className="text-sm font-semibold text-muted-foreground">
        {index + 1}/{questions.length}
      </p>
      <p className="mt-2 text-lg leading-7 font-semibold text-card-foreground">{question.prompt}</p>
      <ul className="mt-5 space-y-2">
        {question.options.map((option, optionIndex) => {
          const isAnswer = optionIndex === question.answer;
          return (
            <li key={option}>
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setPicked(optionIndex);
                  if (isAnswer) setRight((value) => value + 1);
                }}
                className={cn(
                  "w-full rounded-lg border-2 border-transparent px-4 py-3 text-left text-sm leading-5 font-medium text-card-foreground transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  !answered && "hover:border-secondary-strong hover:bg-secondary/60",
                  answered && isAnswer && "border-success bg-success/10 text-success",
                  answered && !isAnswer && picked === optionIndex && "border-warning bg-warning/10 text-warning",
                )}
              >
                {option}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex min-h-10 items-center justify-between gap-4">
        <p role="status" className="text-sm font-semibold text-card-foreground">
          {answered ? (picked === question.answer ? "Correct!" : "Not quite. The right answer is highlighted.") : ""}
        </p>
        {answered ? (
          <button
            type="button"
            onClick={() => {
              setIndex((value) => value + 1);
              setPicked(null);
            }}
            className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            {last ? "See result" : "Next"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
