import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

import {
  Dialog,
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
import {
  editabilityHint,
  editabilityOptions,
  visibilityHint,
  visibilityOptions,
  type AccessSettings,
} from "./access";

type Option<T extends string> = { value: T; label: string; disabled?: boolean };

function AccessSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current?.label ?? ""}`}
          className="group inline-flex h-10 items-center gap-2 rounded-full bg-secondary-strong pr-4 pl-[18px] text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong/80 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {current?.label}
          <ChevronDown
            className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
            strokeWidth={2.5}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-60 rounded-xl border-secondary-strong bg-popover p-2 shadow-xl"
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            {...(option.disabled ? { disabled: true } : {})}
            onSelect={() => onChange(option.value)}
            className="h-10 cursor-pointer rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground data-[disabled]:text-muted-foreground data-[disabled]:opacity-70"
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ManageAccessDialog({
  open,
  onOpenChange,
  value,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: AccessSettings;
  onSave: (value: AccessSettings) => void;
}) {
  const [draft, setDraft] = useState(value);

  // Reopening always starts from the saved settings, so closing without Save discards changes.
  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-20 w-[calc(100%-2rem)] max-w-[800px] translate-y-0 gap-0 rounded-2xl border-0 bg-card p-0 shadow-2xl sm:rounded-2xl [&>button]:hidden">
        <div className="px-6 pt-10 pb-10 sm:px-8 sm:pt-12">
          <DialogTitle className="text-[32px] leading-10 font-bold text-card-foreground">
            Manage access
          </DialogTitle>
          <DialogDescription className="sr-only">
            Choose who can see and who can edit this flashcard set.
          </DialogDescription>
          <div className="mt-5 grid gap-8 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-card-foreground">Visible to</p>
              <div className="mt-4">
                <AccessSelect
                  label="Visible to"
                  value={draft.visibleTo}
                  options={visibilityOptions}
                  onChange={(visibleTo) => {
                    if (visibleTo !== "classes") setDraft((prev) => ({ ...prev, visibleTo }));
                  }}
                />
              </div>
              <p className="mt-5 text-base text-card-foreground">
                {visibilityHint[draft.visibleTo]}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-card-foreground">Editable by</p>
              <div className="mt-4">
                <AccessSelect
                  label="Editable by"
                  value={draft.editableBy}
                  options={editabilityOptions}
                  onChange={(editableBy) => setDraft((prev) => ({ ...prev, editableBy }))}
                />
              </div>
              <p className="mt-5 text-base text-card-foreground">
                {editabilityHint[draft.editableBy]}
              </p>
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-border/50 px-4 py-4">
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onOpenChange(false);
            }}
            className="inline-flex h-10 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            Save
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
