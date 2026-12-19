import { useState, type ReactNode } from "react";
import * as RadioGroup from "@radix-ui/react-radio-group";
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
import type { Sorting } from "@/lib/study-session";
import { cn } from "@/lib/utils";

export type Side = "term" | "definition";

export type StudyOptions = {
  sorting: Sorting;
  starredOnly: boolean;
  front: Side;
  bothSides: boolean;
  textToSpeech: boolean;
};

const sortings: { value: Sorting; label: string; hint: string }[] = [
  {
    value: "browsing",
    label: "Browsing",
    hint: "Standard flashcard flipping. Great for familiarizing yourself with terms.",
  },
  {
    value: "basic",
    label: "Basic sorting",
    hint: "Traditional flashcard sorting. Great for learning new terms and cramming.",
  },
  {
    value: "spaced",
    label: "Spaced repetition sorting",
    hint: "Science-backed sorting. Optimized for long-term learning and time efficiency.",
  },
];

const sides: { value: Side; label: string }[] = [
  { value: "term", label: "Term" },
  { value: "definition", label: "Definition" },
];

const shortcuts: { keys: string; action: string }[] = [
  { keys: "Space", action: "Flip the card" },
  { keys: "←", action: "Still learning, or previous card when browsing" },
  { keys: "→", action: "Know, or next card when browsing" },
];

const rowTitle = "text-lg leading-7 font-semibold text-card-foreground";

function ToggleRow({
  label,
  checked,
  disabled = false,
  note,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  note?: ReactNode;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-6">
      <span className="min-w-0">
        <span className={cn(rowTitle, "block")}>{label}</span>
        {note ? <span className="mt-1 block text-sm text-muted-foreground">{note}</span> : null}
      </span>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        className="data-[state=unchecked]:bg-secondary-strong [&>span]:bg-foreground"
      />
    </label>
  );
}

export function OptionsDialog({
  open,
  onOpenChange,
  options,
  starredCount,
  onChange,
  onRestart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: StudyOptions;
  starredCount: number;
  onChange: (patch: Partial<StudyOptions>) => void;
  onRestart: () => void;
}) {
  const [sortingOpen, setSortingOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const front = sides.find((side) => side.value === options.front);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[5vh] max-h-[90vh] w-[calc(100%-2rem)] max-w-[800px] translate-y-0 gap-0 overflow-y-auto rounded-3xl border-0 bg-card p-0 shadow-2xl sm:rounded-3xl [&>button]:hidden">
        <div className="px-6 pt-5 pb-8 sm:px-10">
          <div className="flex justify-end sm:-mr-5">
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close options"
                className="inline-flex size-[50px] items-center justify-center rounded-full bg-secondary text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-7" />
              </button>
            </DialogClose>
          </div>
          <DialogTitle className="text-[40px] leading-[48px] font-bold text-card-foreground">
            Options
          </DialogTitle>
          <DialogDescription className="sr-only">
            Choose how your flashcards are sorted, shown and read aloud.
          </DialogDescription>

          <button
            type="button"
            aria-expanded={sortingOpen}
            onClick={() => setSortingOpen((value) => !value)}
            className="mt-8 flex w-full items-center justify-between rounded-lg py-2 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className={rowTitle}>Flashcard sorting</span>
            <ChevronDown
              className={cn("mr-1 size-6 transition-transform duration-200", sortingOpen && "rotate-180")}
              strokeWidth={2.5}
            />
          </button>
          {sortingOpen ? (
            <RadioGroup.Root
              value={options.sorting}
              onValueChange={(value) => {
                const next = sortings.find((sorting) => sorting.value === value);
                if (next) onChange({ sorting: next.value });
              }}
              aria-label="Flashcard sorting"
              className="mt-4 space-y-5"
            >
              {sortings.map((sorting) => (
                <label
                  key={sorting.value}
                  className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4"
                >
                  <span className="min-w-0">
                    <span className={cn(rowTitle, "block")}>{sorting.label}</span>
                    <span className="mt-0.5 block text-sm text-card-foreground">{sorting.hint}</span>
                  </span>
                  <RadioGroup.Item
                    value={sorting.value}
                    aria-label={sorting.label}
                    className="flex size-[26px] shrink-0 items-center justify-center rounded-full border-2 border-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <RadioGroup.Indicator className="size-3 rounded-full bg-foreground" />
                  </RadioGroup.Item>
                </label>
              ))}
            </RadioGroup.Root>
          ) : null}

          <div className="mt-4">
            <ToggleRow
              label="Study only starred terms"
              checked={options.starredOnly}
              disabled={starredCount === 0}
              note={starredCount === 0 ? "Star a card first to use this." : null}
              onChange={(starredOnly) => onChange({ starredOnly })}
            />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
              <span className={rowTitle}>Front</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Front: ${front?.label ?? ""}`}
                    className="group inline-flex h-[50px] items-center gap-3 rounded-full bg-secondary pr-5 pl-6 text-base font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {front?.label}
                    <ChevronDown
                      className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
                      strokeWidth={2.5}
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={6}
                  className="w-44 rounded-xl border-secondary-strong bg-popover p-2 shadow-xl"
                >
                  {sides.map((side) => (
                    <DropdownMenuItem
                      key={side.value}
                      onSelect={() => onChange({ front: side.value })}
                      className="h-10 cursor-pointer rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground"
                    >
                      {side.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <ToggleRow
              label="Show both sides of cards"
              checked={options.bothSides}
              onChange={(bothSides) => onChange({ bothSides })}
            />
          </div>

          <div className="border-t border-border/60 py-8">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
              <span className={rowTitle}>Keyboard shortcuts</span>
              <button
                type="button"
                aria-expanded={shortcutsOpen}
                onClick={() => setShortcutsOpen((value) => !value)}
                className="inline-flex h-10 items-center gap-3 rounded-full px-2 text-lg font-semibold text-primary-soft outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {shortcutsOpen ? "Hide" : "View"}
                <ChevronDown
                  className={cn("size-6 transition-transform duration-200", shortcutsOpen && "rotate-180")}
                  strokeWidth={2.5}
                />
              </button>
            </div>
            {shortcutsOpen ? (
              <dl className="mt-5 space-y-3">
                {shortcuts.map((shortcut) => (
                  <div key={shortcut.keys} className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-4">
                    <dt>
                      <kbd className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border-2 border-secondary-strong bg-secondary px-2 font-sans text-sm font-semibold">
                        {shortcut.keys}
                      </kbd>
                    </dt>
                    <dd className="text-sm text-card-foreground">{shortcut.action}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          <div className="border-t border-border/60 py-2">
            <ToggleRow
              label="Text to speech"
              checked={options.textToSpeech}
              onChange={(textToSpeech) => onChange({ textToSpeech })}
            />
          </div>

          <div className="border-t border-border/60 py-6">
            <button
              type="button"
              onClick={() => {
                onRestart();
                onOpenChange(false);
              }}
              className="rounded-md text-lg font-semibold text-destructive outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Restart Flashcards
            </button>
          </div>

          <div className="border-t border-border/60 pt-8">
            <a
              href="https://quizlet.com/privacy"
              target="_blank"
              rel="noreferrer"
              className="rounded-md text-lg font-semibold text-primary-soft outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
