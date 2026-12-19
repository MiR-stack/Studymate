import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { CircleCheck, CircleDashed, CirclePlus, ListFilter, PenLine, Plus, SquareStack, X } from "lucide-react";
import { toast } from "sonner";

import { FlashcardsIcon } from "@/components/home/icons";
import { MatchIcon } from "@/components/match/match-icon";
import { TestIcon } from "@/components/test/test-icon";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { folderStudyId, type Folder } from "@/lib/folders";
import { toLibrarySet } from "@/lib/library";
import { folderQuery, queryKeys, recentsQuery, setsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const contentClass =
  "top-[5vh] max-h-[90vh] w-[calc(100%-2rem)] max-w-[800px] translate-y-0 gap-0 overflow-y-auto rounded-3xl border-0 bg-card p-0 shadow-2xl sm:rounded-3xl [&>button]:hidden";

function Shell({
  open,
  onOpenChange,
  closeLabel,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClass}>
        <div className="px-6 pt-4 pb-8 sm:px-8">
          <div className="flex justify-end sm:-mr-4">
            <DialogClose asChild>
              <button
                type="button"
                aria-label={closeLabel}
                className="inline-flex size-10 items-center justify-center rounded-full bg-secondary text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-6" />
              </button>
            </DialogClose>
          </div>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const titleClass = "text-3xl leading-10 font-bold text-card-foreground";

const modeClass =
  "flex h-[58px] w-full items-center gap-4 rounded-lg border-2 border-secondary px-4 text-left text-base font-semibold text-card-foreground transition-colors outline-hidden hover:border-secondary-strong hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring";

const studyModes = [
  { label: "Flashcards", to: "/study/$setId", icon: <SquareStack className="size-7 fill-primary text-info" /> },
  { label: "Learn", to: "/learn/$setId", icon: <CircleDashed className="size-7 text-primary" strokeWidth={3} /> },
  { label: "Test", to: "/test/$setId", icon: <TestIcon className="size-7" /> },
  { label: "Match", to: "/match/$setId", icon: <MatchIcon className="size-8" /> },
] as const;

export function StudyFolderDialog({
  folder,
  open,
  onOpenChange,
}: {
  folder: Folder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Shell open={open} onOpenChange={onOpenChange} closeLabel="Close study options">
      <DialogTitle className={titleClass}>Study this folder</DialogTitle>
      <DialogDescription className="mt-4 text-xl leading-7 font-normal text-card-foreground">
        How do you want to study?
      </DialogDescription>
      <ul className="mt-12 grid gap-5 sm:grid-cols-2">
        {studyModes.map((mode) => (
          <li key={mode.label}>
            <Link to={mode.to} params={{ setId: folderStudyId(folder.id) }} className={modeClass}>
              <span className="flex w-8 shrink-0 justify-center">{mode.icon}</span>
              {mode.label}
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => toast("Write isn't available yet")}
            className={modeClass}
          >
            <span className="flex w-8 shrink-0 justify-center">
              <PenLine className="size-7 fill-primary text-info" />
            </span>
            Write
          </button>
        </li>
      </ul>
    </Shell>
  );
}

type Source = "recents" | "library";

const chip = (active: boolean) =>
  cn(
    "inline-flex h-10 items-center rounded-full border-2 px-4 text-sm font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "border-foreground text-foreground"
      : "border-transparent bg-secondary text-foreground hover:bg-secondary-strong",
  );

function Dot() {
  return <span aria-hidden className="mx-2 inline-block size-1 rounded-full bg-current align-middle" />;
}

export function AddSetsDialog({
  folder,
  open,
  onOpenChange,
}: {
  folder: Folder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [source, setSource] = useState<Source>("recents");
  const queryClient = useQueryClient();
  const { data: library = [] } = useQuery({ ...setsQuery(), enabled: open });
  const { data: recents = [] } = useQuery({ ...recentsQuery, enabled: open });
  const librarySets = library.map(toLibrarySet);
  const recentSets = recents.map((item) =>
    toLibrarySet({
      id: item.id,
      title: item.title,
      cardCount: item.cardCount,
      updatedAt: item.lastActivityAt,
    }),
  );
  const sets =
    source === "recents"
      ? recentSets
      : [...librarySets].sort((a, b) => a.title.localeCompare(b.title));

  const toggle = useMutation({
    mutationFn: async (setId: string) => {
      if (folder.setIds.includes(setId)) await api.removeSetFromFolder(folder.id, setId);
      else await api.addSetToFolder(folder.id, setId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.folder(folder.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.folders });
    },
  });

  return (
    <Shell open={open} onOpenChange={onOpenChange} closeLabel="Close add study materials">
      <DialogTitle className={titleClass}>Add study materials</DialogTitle>
      <DialogDescription className="sr-only">
        Choose the flashcard sets to keep in {folder.name}.
      </DialogDescription>
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={source === "recents"}
          onClick={() => setSource("recents")}
          className={chip(source === "recents")}
        >
          Recents
        </button>
        <button
          type="button"
          aria-pressed={source === "library"}
          onClick={() => setSource("library")}
          className={chip(source === "library")}
        >
          Your library
        </button>
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <p className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-card-foreground">
          <span className="truncate">Flashcard sets</span>
          <ListFilter className="size-4 shrink-0" />
        </p>
        <Link
          to="/create-set"
          className="inline-flex shrink-0 items-center gap-2 rounded-sm text-sm font-semibold text-primary-soft outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-5" />
          Create new
        </Link>
      </div>
      <ul className="-mx-4 mt-3 space-y-0.5 overflow-hidden rounded-xl sm:-mx-5">
        {sets.map((set) => {
          const added = folder.setIds.includes(set.id);
          return (
            <li
              key={set.id}
              className="grid min-h-[88px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 bg-background px-5 py-3"
            >
              <span
                className={cn(
                  "flex size-[50px] shrink-0 items-center justify-center rounded-lg bg-secondary",
                  set.draft ? "text-muted-foreground/60" : "text-info",
                )}
              >
                <FlashcardsIcon className="size-6" />
              </span>
              <div className="min-w-0 text-base leading-6 font-semibold text-card-foreground">
                {set.draft ? (
                  <p className="truncate">
                    <span className="sr-only">{set.title}, </span>Draft
                    <Dot />
                    by you
                  </p>
                ) : (
                  <>
                    <p className="truncate">{set.title}</p>
                    <p className="truncate">
                      Flashcard set
                      <Dot />
                      {set.terms} terms
                      <Dot />
                      by you
                    </p>
                  </>
                )}
              </div>
              <button
                type="button"
                aria-pressed={added}
                aria-label={added ? `Remove ${set.title} from folder` : `Add ${set.title} to folder`}
                onClick={() => toggle.mutate(set.id)}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                {added ? (
                  <CircleCheck className="size-7 fill-foreground text-background" />
                ) : (
                  <CirclePlus className="size-7" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex justify-end sm:-mr-4">
        <DialogClose asChild>
          <button
            type="button"
            className="inline-flex h-[70px] items-center rounded-full bg-primary px-10 text-xl font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            Done
          </button>
        </DialogClose>
      </div>
    </Shell>
  );
}

function CreateFolderForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const valid = name.trim() !== "";
  const create = useMutation({
    mutationFn: () => api.createFolder({ name: name.trim() }),
    onSuccess: (folder) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.folders });
      queryClient.setQueryData(folderQuery(folder.id).queryKey, folder);
      void navigate({ to: "/folders/$folderId", params: { folderId: folder.id } });
    },
    onError: () => toast("Couldn't create that folder. Please try again."),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || create.isPending) return;
        create.mutate();
      }}
    >
      <DialogTitle className={titleClass}>Create a new folder</DialogTitle>
      <DialogDescription className="sr-only">Name the folder, then add sets to it.</DialogDescription>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={60}
        autoFocus
        aria-label="Folder name"
        placeholder="Enter a title"
        className="mt-8 h-14 w-full rounded-lg border-2 border-transparent bg-secondary px-5 text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground focus:border-info"
      />
      <div className="mt-8 flex justify-end">
        <button
          type="submit"
          disabled={!valid || create.isPending}
          className="inline-flex h-14 items-center rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          Create folder
        </button>
      </div>
    </form>
  );
}

export function CreateFolderDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Shell open={open} onOpenChange={onOpenChange} closeLabel="Close create folder">
      {/* Mounted only while open, so every opening starts with an empty name. */}
      <CreateFolderForm />
    </Shell>
  );
}
