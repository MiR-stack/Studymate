import { Check, X } from "lucide-react";

import { isCorrect, questionTypes, type Question, type TestResponse } from "@/lib/test-builder";
import { cn } from "@/lib/utils";

export function QuestionList({
  questions,
  responses,
  submitted,
  onSelect,
  onHide,
}: {
  questions: readonly Question[];
  responses: readonly TestResponse[];
  submitted: boolean;
  onSelect: (index: number) => void;
  onHide: () => void;
}) {
  const numbered = questions.map((question, index) => ({ question, index }));
  return (
    <nav
      aria-label="Question list"
      className="fixed top-[82px] bottom-0 left-0 z-20 w-60 overflow-y-auto bg-background px-6 pt-8 pb-10 shadow-2xl xl:shadow-none"
    >
      <button
        type="button"
        onClick={onHide}
        className="-ml-2 inline-flex h-10 items-center gap-3.5 rounded-lg px-2 text-[15px] font-semibold text-muted-foreground transition-colors outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-5" />
        Hide question list
      </button>
      {questionTypes.map((type) => {
        const items = numbered.filter((item) => item.question.type === type.value);
        if (items.length === 0) return null;
        return (
          <section key={type.value} className="mt-7">
            <h2 className="mb-2 px-2 text-[15px] font-semibold text-primary-soft">{type.label}</h2>
            <ol>
              {items.map(({ question, index }) => {
                const answered = responses[index] !== undefined;
                const right = isCorrect(question, responses[index]);
                const state = submitted ? (right ? ", correct" : ", incorrect") : answered ? ", answered" : "";
                return (
                  <li key={index}>
                    <button
                      type="button"
                      aria-label={`Question ${index + 1}${state}`}
                      onClick={() => onSelect(index)}
                      className={cn(
                        "flex h-[35px] w-full items-center gap-3 rounded-lg px-2 text-left text-[15px] font-bold transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                        submitted
                          ? right
                            ? "text-success"
                            : "text-warning"
                          : answered
                            ? "text-muted-foreground"
                            : "text-foreground",
                      )}
                    >
                      {submitted ? (
                        right ? (
                          <Check className="size-4 shrink-0" strokeWidth={3} />
                        ) : (
                          <X className="size-4 shrink-0" strokeWidth={3} />
                        )
                      ) : null}
                      {index + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </nav>
  );
}
