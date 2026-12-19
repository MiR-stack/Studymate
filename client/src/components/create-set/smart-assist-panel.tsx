import { useEffect, useRef, useState } from "react";
import { ArrowUp, Gauge, Info, PanelLeft, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

const roundButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring";

export function SmartAssistPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) promptRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const canSend = prompt.trim() !== "" || fileName !== null;
  const send = () => {
    if (!canSend) return;
    toast("Smart Assist can't create cards yet", {
      description: "Your prompt is kept here so you can come back to it.",
    });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      <section
        role="dialog"
        aria-label="Smart Assist"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
        className="pointer-events-auto w-full max-w-[1000px] animate-in rounded-2xl border-2 border-secondary bg-background p-4 shadow-2xl duration-200 fade-in-0 slide-in-from-bottom-4"
      >
        <div className="flex items-start gap-3">
          <textarea
            ref={promptRef}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            aria-label="Prompt"
            placeholder="Enter a prompt, paste notes or upload a document."
            rows={2}
            className="max-h-48 min-h-14 min-w-0 flex-1 resize-none bg-transparent px-1 pt-1.5 text-base leading-6 text-foreground outline-hidden [field-sizing:content] placeholder:text-muted-foreground"
          />
          <button
            type="button"
            aria-label="Close Smart Assist"
            onClick={onClose}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-5" />
          </button>
        </div>

        {fileName ? (
          <p className="mt-2 inline-flex max-w-full items-center gap-2 rounded-full bg-secondary py-1 pr-1 pl-3 text-sm font-semibold">
            <span className="truncate">{fileName}</span>
            <button
              type="button"
              aria-label={`Remove ${fileName}`}
              onClick={() => {
                setFileName(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-full outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" />
            </button>
          </p>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Upload a document"
              title="Upload a document"
              onClick={() => fileRef.current?.click()}
              className={cn(roundButton, "bg-secondary-strong hover:bg-secondary-strong/80")}
            >
              <Plus className="size-6" strokeWidth={2} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md"
              className="hidden"
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
            />
            <span className="inline-flex h-10 min-w-0 items-center gap-2 rounded-full bg-secondary px-[18px] text-sm font-semibold text-foreground">
              <Info className="size-4 shrink-0" />
              <span className="truncate">Enhanced by AI</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" aria-label="Response speed" title="Response speed" className={roundButton}>
              <Gauge className="size-5" />
            </button>
            <button type="button" aria-label="Show panel" title="Show panel" className={roundButton}>
              <PanelLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Send"
              disabled={!canSend}
              onClick={send}
              className={cn(
                roundButton,
                canSend
                  ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                  : "cursor-not-allowed text-muted-foreground/50 hover:bg-secondary",
              )}
            >
              <ArrowUp className="size-5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
