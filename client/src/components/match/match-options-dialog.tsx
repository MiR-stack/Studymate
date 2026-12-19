import { X } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

export function MatchOptionsDialog({
  open,
  onOpenChange,
  starredOnly,
  starredCount,
  onStarredOnlyChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  starredOnly: boolean;
  starredCount: number;
  onStarredOnlyChange: (starredOnly: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[100px] w-[calc(100%-2rem)] max-w-[800px] translate-y-0 gap-0 rounded-3xl border-0 bg-card p-0 shadow-2xl sm:rounded-3xl [&>button]:hidden">
        <div className="px-6 pt-5 pb-10 sm:px-10">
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
          <DialogDescription className="sr-only">Choose which terms Match uses.</DialogDescription>
          <label className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-2">
            <span className="min-w-0">
              <span className="block text-lg leading-7 font-semibold text-card-foreground">
                Study only starred terms
              </span>
              {starredCount === 0 ? (
                <span className="mt-1 block text-sm text-muted-foreground">
                  Star a card in Flashcards first to use this.
                </span>
              ) : null}
            </span>
            <Switch
              checked={starredOnly}
              disabled={starredCount === 0}
              onCheckedChange={onStarredOnlyChange}
              className="data-[state=unchecked]:bg-secondary-strong [&>span]:bg-foreground"
            />
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}
