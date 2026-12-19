import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import {
  NEW_LINE,
  TAB,
  customSeparator,
  importPlaceholder,
  parseImport,
  type ImportedCard,
} from "@/lib/import-cards";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

const termOptions: Option[] = [
  { value: "tab", label: "Tab" },
  { value: "comma", label: "Comma" },
];
const cardOptions: Option[] = [
  { value: "newline", label: "New line" },
  { value: "semicolon", label: "Semicolon" },
];

const radioClass =
  "size-5 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-foreground outline-hidden transition-shadow checked:bg-foreground checked:shadow-[inset_0_0_0_3px_var(--card)] focus-visible:ring-2 focus-visible:ring-ring";

function SeparatorGroup({
  legend,
  options,
  choice,
  custom,
  onChoice,
  onCustom,
}: {
  legend: string;
  options: Option[];
  choice: string;
  custom: string;
  onChoice: (value: string) => void;
  onCustom: (value: string) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-bold text-card-foreground">{legend}</legend>
      <div className="mt-5 space-y-5">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2.5 text-base font-semibold">
            <input
              type="radio"
              name={name}
              checked={choice === option.value}
              onChange={() => onChoice(option.value)}
              className={radioClass}
            />
            {option.label}
          </label>
        ))}
        <div className="flex items-center gap-2.5">
          <input
            type="radio"
            name={name}
            aria-label={`${legend}: custom`}
            checked={choice === "custom"}
            onChange={() => onChoice("custom")}
            className={radioClass}
          />
          <input
            value={custom}
            onFocus={() => onChoice("custom")}
            onChange={(event) => onCustom(event.target.value)}
            aria-label={`${legend}: custom separator`}
            placeholder="Custom"
            className="h-14 w-full max-w-[277px] min-w-0 rounded-lg border-2 border-transparent bg-secondary px-4 text-base font-semibold text-foreground transition-colors outline-hidden placeholder:text-foreground/85 focus:border-info"
          />
        </div>
      </div>
    </fieldset>
  );
}

export function ImportDialog({
  open,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (cards: ImportedCard[]) => void;
}) {
  const [text, setText] = useState("");
  const [termChoice, setTermChoice] = useState("tab");
  const [termCustom, setTermCustom] = useState("");
  const [cardChoice, setCardChoice] = useState("newline");
  const [cardCustom, setCardCustom] = useState("");

  // Every opening starts clean, so a cancelled import leaves nothing behind.
  useEffect(() => {
    if (!open) return;
    setText("");
    setTermChoice("tab");
    setTermCustom("");
    setCardChoice("newline");
    setCardCustom("");
  }, [open]);

  const termSeparator =
    termChoice === "comma" ? "," : termChoice === "custom" ? customSeparator(termCustom, TAB) : TAB;
  const cardSeparator =
    cardChoice === "semicolon"
      ? ";"
      : cardChoice === "custom"
        ? customSeparator(cardCustom, NEW_LINE)
        : NEW_LINE;

  const cards = useMemo(
    () => parseImport(text, termSeparator, cardSeparator),
    [text, termSeparator, cardSeparator],
  );

  // Tab is a separator here, so the key types one instead of leaving the box.
  const insertTab = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const area = event.currentTarget;
    area.setRangeText("\t", area.selectionStart, area.selectionEnd, "end");
    setText(area.value);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content className="fixed inset-0 z-50 flex flex-col bg-card text-card-foreground outline-hidden data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4">
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-8 sm:px-8">
            <div className="flex items-start justify-between gap-4">
              <p className="pt-3 text-base leading-6">
                <DialogPrimitive.Title asChild>
                  <strong className="font-bold">Import your data.</strong>
                </DialogPrimitive.Title>{" "}
                <DialogPrimitive.Description asChild>
                  <span>Copy and Paste your data here (from Word, Excel, Google Docs, etc.)</span>
                </DialogPrimitive.Description>
              </p>
              <DialogPrimitive.Close
                aria-label="Close"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-6" />
              </DialogPrimitive.Close>
            </div>

            <textarea
              autoFocus
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={insertTab}
              aria-label="Your data"
              placeholder={importPlaceholder(termSeparator, cardSeparator)}
              spellCheck={false}
              className="mt-4 block h-[200px] w-full resize-y rounded-xs border-2 border-foreground bg-transparent px-4 py-5 text-base leading-6 whitespace-pre-wrap text-foreground outline-hidden [tab-size:6] placeholder:text-muted-foreground/60 focus:border-info"
            />

            <div className="mt-9 flex flex-wrap gap-x-12 gap-y-8">
              <SeparatorGroup
                legend="Between term and definition"
                options={termOptions}
                choice={termChoice}
                custom={termCustom}
                onChoice={setTermChoice}
                onCustom={setTermCustom}
              />
              <SeparatorGroup
                legend="Between cards"
                options={cardOptions}
                choice={cardChoice}
                custom={cardCustom}
                onChoice={setCardChoice}
                onCustom={setCardCustom}
              />
            </div>

            <h3 className="mt-6 text-xl font-bold">
              Preview{" "}
              <span className="text-sm font-normal" aria-live="polite">
                {cards.length} {cards.length === 1 ? "card" : "cards"}
              </span>
            </h3>
            {cards.length === 0 ? (
              <p className="mt-3 text-base">Nothing to preview yet.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {cards.map((card, index) => (
                  <li key={index} className="flex items-center rounded-lg bg-background">
                    <span className="w-12 shrink-0 text-center text-base font-bold">{index + 1}</span>
                    <div className="grid min-w-0 flex-1 gap-x-6 gap-y-3 rounded-2xl bg-secondary p-4 sm:grid-cols-2">
                      {(["term", "definition"] as const).map((side) => (
                        <div key={side} className="min-w-0">
                          <div className="flex min-h-12 items-center rounded-lg bg-background px-4 py-2 text-base font-semibold break-words text-muted-foreground">
                            {card[side] || "\u00A0"}
                          </div>
                          <span className="mt-2 block text-xs font-semibold tracking-wide text-foreground/80 uppercase">
                            {side}
                          </span>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex shrink-0 justify-end gap-4 border-t border-border/60 px-4 py-4">
            <DialogPrimitive.Close className="inline-flex h-10 items-center rounded-full bg-secondary px-[18px] text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring">
              Cancel import
            </DialogPrimitive.Close>
            <button
              type="button"
              disabled={cards.length === 0}
              onClick={() => {
                onImport(cards);
                onOpenChange(false);
              }}
              className={cn(
                "inline-flex h-10 items-center rounded-full px-[18px] text-sm font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                cards.length === 0
                  ? "cursor-not-allowed bg-secondary text-muted-foreground/50"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover",
              )}
            >
              Import
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}
