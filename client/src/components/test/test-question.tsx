import { Check, Volume2, X } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isCorrect, type Question, type TestResponse } from "@/lib/test-builder";
import { cn } from "@/lib/utils";

const sideLabel = { term: "Term", definition: "Definition" } as const;
const hint = {
  trueFalse: "Choose an answer",
  multipleChoice: "Choose an answer",
  matching: "Select the match",
  written: "Your answer",
} as const;

const choice =
  "flex min-h-[72px] w-full items-center rounded-lg border-2 px-5 py-4 text-left text-lg leading-[30px] transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default sm:min-h-[104px]";

function choiceLook(selected: boolean, right: boolean, submitted: boolean) {
  if (!submitted) {
    return selected
      ? "border-primary-soft bg-primary/25"
      : "border-secondary-strong hover:border-primary-soft";
  }
  if (right) return "border-success text-success";
  return selected ? "border-destructive text-destructive" : "border-secondary-strong opacity-60";
}

export function TestQuestion({
  question,
  index,
  total,
  response,
  submitted,
  onRespond,
}: {
  question: Question;
  index: number;
  total: number;
  response: TestResponse;
  submitted: boolean;
  onRespond: (response: TestResponse) => void;
}) {
  const correct = isCorrect(question, response);
  const truth = question.proposed === question.answer ? "true" : "false";
  const choices =
    question.type === "trueFalse"
      ? [
          { value: "true", label: "True", right: truth === "true" },
          { value: "false", label: "False", right: truth === "false" },
        ]
      : question.options.map((option) => ({
          value: option,
          label: option,
          right: option === question.answer,
        }));

  return (
    <section
      id={`question-${index + 1}`}
      aria-label={`Question ${index + 1} of ${total}`}
      className="relative scroll-mt-[100px] rounded-2xl bg-secondary px-5 pt-10 pb-8 sm:rounded-3xl sm:px-10"
    >
      <p className="absolute top-8 right-5 text-base text-secondary-strong sm:right-8">
        {index + 1} of {total}
      </p>
      <div className="flex items-center gap-3 text-base font-semibold">
        {sideLabel[question.promptSide]}
        <button
          type="button"
          aria-label="Read this question aloud"
          onClick={() => {
            if (!("speechSynthesis" in window)) return;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(question.prompt));
          }}
          className="inline-flex size-8 items-center justify-center rounded-full outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Volume2 className="size-[18px]" />
        </button>
      </div>

      <div
        className={cn(
          "mt-5 text-xl leading-9 sm:text-2xl sm:leading-10",
          question.proposed !== null && "grid gap-6 sm:grid-cols-2 sm:gap-10",
        )}
      >
        <p>{question.prompt}</p>
        {question.proposed !== null ? (
          <div className="border-t-2 border-secondary-strong pt-5 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-10">
            <p className="mb-3 text-base leading-6 font-semibold">
              {sideLabel[question.promptSide === "term" ? "definition" : "term"]}
            </p>
            <p>{question.proposed}</p>
          </div>
        ) : null}
      </div>

      <p className="mt-8 mb-5 flex items-center gap-2 text-base font-semibold">
        {submitted ? (
          correct ? (
            <span className="inline-flex items-center gap-2 text-success">
              <Check className="size-5" strokeWidth={3} /> Correct
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-destructive">
              <X className="size-5" strokeWidth={3} />
              {response === undefined ? "Skipped" : response === null ? "You didn't know this" : "Incorrect"}
            </span>
          )
        ) : (
          hint[question.type]
        )}
      </p>

      {question.type === "written" ? (
        <input
          type="text"
          aria-label={`Answer to question ${index + 1}`}
          placeholder="Type the answer"
          value={response ?? ""}
          disabled={submitted}
          onChange={(event) => onRespond(event.target.value.trim() === "" ? undefined : event.target.value)}
          className={cn(
            "h-14 w-full rounded-lg border-2 bg-background/40 px-5 text-lg outline-hidden placeholder:text-muted-foreground focus-visible:border-primary-soft",
            submitted ? (correct ? "border-success" : "border-destructive") : "border-secondary-strong",
          )}
        />
      ) : question.type === "matching" ? (
        <Select
          value={response ?? ""}
          disabled={submitted}
          onValueChange={(value) => onRespond(value)}
        >
          <SelectTrigger
            aria-label={`Match for question ${index + 1}`}
            className={cn(
              "h-auto min-h-14 w-full rounded-lg border-2 bg-background/40 px-5 py-3 text-left text-lg whitespace-normal [&>span]:line-clamp-none",
              submitted ? (correct ? "border-success" : "border-destructive") : "border-secondary-strong",
            )}
          >
            <SelectValue placeholder="Select from the list" />
          </SelectTrigger>
          <SelectContent className="max-w-[calc(100vw-2rem)] rounded-xl border-secondary-strong bg-popover">
            {question.options.map((option) => (
              <SelectItem key={option} value={option} className="cursor-pointer py-3 text-base">
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-[30px] sm:gap-y-[30px]">
          {choices.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={response === item.value}
              disabled={submitted}
              onClick={() => onRespond(item.value)}
              className={cn(choice, choiceLook(response === item.value, item.right, submitted))}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {submitted ? (
        !correct && (question.type === "written" || question.type === "matching") ? (
          <p className="mt-5 text-base">
            <span className="font-semibold text-success">Correct answer: </span>
            {question.answer}
          </p>
        ) : null
      ) : (
        <div className="mt-7 text-center">
          <button
            type="button"
            aria-pressed={response === null}
            onClick={() => onRespond(response === null ? undefined : null)}
            className="rounded-md text-base font-semibold text-primary-soft outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {response === null ? "Marked as don't know — undo" : "Don't know?"}
          </button>
        </div>
      )}
    </section>
  );
}
