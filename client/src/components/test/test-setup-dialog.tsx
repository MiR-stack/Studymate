import { useState } from "react";
import { ChevronDown, X } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  clampCount,
  questionTypes,
  type AnswerWith,
  type TestConfig,
} from "@/lib/test-builder";
import { TestIcon } from "./test-icon";

const answerWithOptions: { value: AnswerWith; label: string }[] = [
  { value: "term", label: "Term" },
  { value: "definition", label: "Definition" },
  { value: "both", label: "Both" },
];

const rowTitle = "text-lg leading-7 font-semibold text-card-foreground";

function SetupForm({
  title,
  max,
  config,
  onStart,
}: {
  title: string;
  max: number;
  config: TestConfig;
  onStart: (config: TestConfig) => void;
}) {
  const [count, setCount] = useState(String(config.count));
  const [answerWith, setAnswerWith] = useState(config.answerWith);
  const [types, setTypes] = useState(config.types);
  const selected = answerWithOptions.find((option) => option.value === answerWith);
  const noType = questionTypes.every((type) => !types[type.value]);

  return (
    <form
      className="px-6 pt-5 pb-10 sm:px-10"
      onSubmit={(event) => {
        event.preventDefault();
        if (noType) return;
        onStart({ count: clampCount(Number(count), max), answerWith, types });
      }}
    >
      <div className="flex justify-end sm:-mr-5">
        <DialogClose asChild>
          <button
            type="button"
            aria-label="Close test set-up"
            className="inline-flex size-[50px] items-center justify-center rounded-full bg-secondary text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-7" />
          </button>
        </DialogClose>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="min-w-0">
          <p className="truncate text-2xl leading-8 font-semibold text-card-foreground">{title}</p>
          <DialogTitle className="mt-1 text-3xl leading-tight font-bold text-card-foreground sm:text-[40px] sm:leading-[48px]">
            Set up your test
          </DialogTitle>
          <DialogDescription className="sr-only">
            Choose how many questions to answer, which side to answer with and the question types.
          </DialogDescription>
        </div>
        <TestIcon className="size-16 shrink-0 sm:size-[92px]" />
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <label htmlFor="test-question-count" className={rowTitle}>
          Questions <span className="ml-1 font-normal">(max {max})</span>
        </label>
        <input
          id="test-question-count"
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={count}
          onChange={(event) => setCount(event.target.value)}
          onBlur={() => setCount(String(clampCount(Number(count), max)))}
          className="h-[70px] w-[108px] rounded-lg border-2 border-transparent bg-secondary px-5 text-lg font-semibold text-foreground outline-hidden [appearance:textfield] focus-visible:border-primary-soft [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b-2 border-secondary-strong/60 pb-5">
        <span className={rowTitle}>Answer with</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Answer with: ${selected?.label ?? ""}`}
              className="group inline-flex h-[50px] items-center gap-3 rounded-full bg-secondary pr-5 pl-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
            >
              {selected?.label}
              <ChevronDown
                className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
                strokeWidth={2.5}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-[300px] max-w-[calc(100vw-3rem)] rounded-2xl border-secondary-strong bg-popover p-2.5 shadow-2xl"
          >
            {answerWithOptions.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onSelect={() => setAnswerWith(option.value)}
                className="h-[50px] cursor-pointer rounded-lg px-5 text-base font-semibold text-foreground focus:bg-accent focus:text-foreground"
              >
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3">
        {questionTypes.map((type) => (
          <label
            key={type.value}
            className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-[21px]"
          >
            <span className={rowTitle}>{type.label}</span>
            <Switch
              checked={types[type.value]}
              onCheckedChange={(on) => setTypes((prev) => ({ ...prev, [type.value]: on }))}
              className="data-[state=unchecked]:bg-secondary-strong [&>span]:bg-foreground"
            />
          </label>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
        {noType ? (
          <p role="alert" className="text-sm text-muted-foreground">
            Turn on at least one question type.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={noType}
          className="inline-flex h-[50px] items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:hover:bg-primary"
        >
          Start test
        </button>
      </div>
    </form>
  );
}

export function TestSetupDialog({
  open,
  onOpenChange,
  ...form
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  max: number;
  config: TestConfig;
  onStart: (config: TestConfig) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[5vh] max-h-[90vh] w-[calc(100%-2rem)] max-w-[800px] translate-y-0 gap-0 overflow-y-auto rounded-3xl border-0 bg-card p-0 shadow-2xl sm:rounded-3xl [&>button]:hidden">
        {/* Mounted only while open, so every opening starts from the current settings. */}
        <SetupForm {...form} />
      </DialogContent>
    </Dialog>
  );
}
