import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Globe,
  Keyboard,
  Lock,
  KeyRound,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  accessPillLabel,
  defaultAccess,
  type AccessSettings,
} from "@/components/create-set/access";
import { CardEditor, type DraftCard } from "@/components/create-set/card-editor";
import { ImportDialog } from "@/components/create-set/import-dialog";
import { ManageAccessDialog } from "@/components/create-set/manage-access-dialog";
import { SmartAssistPanel } from "@/components/create-set/smart-assist-panel";
import { AppHeader } from "@/components/home/app-header";
import { MobileNav } from "@/components/home/mobile-nav";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { moveItem } from "@/lib/card-list";
import type { ImportedCard } from "@/lib/import-cards";
import { queryKeys, setQuery } from "@/lib/queries";

const title = "Create a new flashcard set | Quizlet";
const description =
  "Add a title, terms and definitions, and choose who can see and edit your flashcard set.";

type CreateSetSearch = {
  id?: string;
};

export const Route = createFileRoute("/_authenticated/create-set")({
  validateSearch: (search: Record<string, unknown>): CreateSetSearch => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreateSetPage,
});

const emptyCards = (): DraftCard[] => [
  { id: "card-1", term: "", definition: "" },
  { id: "card-2", term: "", definition: "" },
];

const pill =
  "inline-flex h-10 items-center gap-2 rounded-full bg-secondary px-[18px] text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring";
const roundButton =
  "inline-flex size-10 items-center justify-center rounded-full transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const accessIcon = { everyone: Globe, password: KeyRound, me: Lock };

function CreateSetPage() {
  const { id: editingSetId } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [assistOpen, setAssistOpen] = useState(false);
  const [access, setAccess] = useState<AccessSettings>(defaultAccess);
  const [setTitle, setSetTitle] = useState("");
  const [setDescription, setSetDescription] = useState("");
  const [suggestions, setSuggestions] = useState(true);
  const [cards, setCards] = useState<DraftCard[]>(emptyCards);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const nextId = useRef(3);

  const { data: existingSet, isLoading } = useQuery(
    editingSetId ? setQuery(editingSetId) : ({ enabled: false } as any),
  );

  // Load existing set data when editing
  useEffect(() => {
    if (existingSet && editingSetId) {
      console.log("Loading existing set:", existingSet);
      setSetTitle(existingSet.title);
      setSetDescription(existingSet.description || "");

      // Map visibility to access settings
      const visibleTo =
        existingSet.visibility === "public"
          ? "everyone"
          : existingSet.visibility === "password"
            ? "password"
            : ("me" as const);
      const editableBy =
        existingSet.editableBy === "password" ? ("password" as const) : ("owner" as const);
      setAccess({ visibleTo, editableBy });

      // Load cards
      if (existingSet.cards && existingSet.cards.length > 0) {
        const loadedCards = existingSet.cards.map((card) => ({
          id: card.id,
          term: card.term.text,
          definition: card.definition.text,
        }));
        console.log("Loaded cards:", loadedCards);
        setCards(loadedCards);
        nextId.current = loadedCards.length + 1;
      }
    }
  }, [existingSet, editingSetId]);

  const AccessIcon = accessIcon[access.visibleTo];

  const save = useMutation({
    mutationFn: (practice: boolean) => {
      const cardsToSave = cards
        .filter((card) => card.term.trim() !== "" || card.definition.trim() !== "")
        .map((card) => ({
          id: card.id.startsWith("card-") ? undefined : card.id,
          term: card.term.trim() || " ",
          definition: card.definition.trim() || " ",
        }));

      const payload = {
        title: setTitle.trim() || "Untitled",
        description: setDescription.trim() || undefined,
        visibility:
          access.visibleTo === "everyone"
            ? "public"
            : access.visibleTo === "password"
              ? "password"
              : "private",
        editableBy: access.editableBy === "password" ? "password" : "owner",
        cards: cardsToSave,
      };

      if (editingSetId) {
        return api.updateSet(editingSetId, { ...payload, replaceCards: true } as any);
      }
      return api.createSet(payload);
    },
    onSuccess: (set, practice: boolean) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sets() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.recents });
      if (editingSetId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.set(editingSetId) });
      }
      toast.success(
        editingSetId ? "Flashcard set updated successfully" : "Flashcard set created successfully",
      );
      if (practice) void navigate({ to: "/study/$setId", params: { setId: set.id } });
      else void navigate({ to: "/flashcards" });
    },
    onError: () =>
      toast.error(
        editingSetId
          ? "Couldn't update this set. Please try again."
          : "Couldn't create this set. Please try again.",
      ),
  });

  const addCard = () => {
    const id = `card-${nextId.current}`;
    nextId.current += 1;
    setCards((prev) => [...prev, { id, term: "", definition: "" }]);
  };

  // Imported cards take the place of untouched blank cards and follow anything already typed.
  const importCards = (imported: ImportedCard[]) => {
    const added = imported.map((card) => {
      const id = `card-${nextId.current}`;
      nextId.current += 1;
      return { id, ...card };
    });
    setCards((prev) => {
      const blank = (card: DraftCard) => card.term.trim() === "" && card.definition.trim() === "";
      const next = [...prev.filter((card) => !blank(card)), ...added];
      return next.length >= 2 ? next : [...next, ...prev.filter(blank).slice(0, 2 - next.length)];
    });
  };

  const dragOver = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    setCards((prev) =>
      moveItem(
        prev,
        prev.findIndex((card) => card.id === draggingId),
        prev.findIndex((card) => card.id === targetId),
      ),
    );
  };

  const reset = () => {
    setSetTitle("");
    setSetDescription("");
    setCards(emptyCards());
    setAccess(defaultAccess);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader
        onOpenMobileNav={() => setMobileNavOpen(true)}
        searchPlaceholder="Search for a question"
        showAsk={false}
      />
      <MobileNav open={mobileNavOpen} onOpenChange={setMobileNavOpen} />

      {isLoading && editingSetId ? (
        <main className="mx-auto w-full max-w-[1284px] px-4 pt-20 pb-24 sm:px-8">
          <div className="flex items-center justify-center py-20">
            <p className="text-lg font-semibold text-muted-foreground">Loading flashcard set...</p>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-[1284px] px-4 pt-20 pb-24 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl leading-8 font-bold">
              {editingSetId ? "Edit flashcard set" : "Create a new flashcard set"}
            </h1>
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate(false)}
                className="inline-flex h-10 items-center rounded-full bg-secondary-strong px-[18px] text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong/80 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              >
                {editingSetId ? "Save" : "Create"}
              </button>
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate(true)}
                className="inline-flex h-10 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              >
                {editingSetId ? "Save and practice" : "Create and practice"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAccessOpen(true)}
            aria-label={`Manage access: ${accessPillLabel[access.visibleTo]}`}
            className="mt-5 inline-flex h-8 items-center gap-2 rounded-full bg-secondary pr-3.5 pl-3 text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
          >
            <AccessIcon className="size-4" />
            {accessPillLabel[access.visibleTo]}
          </button>

          <div className="mt-8 space-y-2">
            <input
              value={setTitle}
              onChange={(event) => setSetTitle(event.target.value)}
              aria-label="Title"
              placeholder="Title"
              className="h-14 w-full rounded-lg border-2 border-transparent bg-secondary px-4 text-base font-semibold text-foreground transition-colors outline-hidden placeholder:text-foreground/90 focus:border-info"
            />
            <textarea
              value={setDescription}
              onChange={(event) => setSetDescription(event.target.value)}
              aria-label="Description"
              placeholder="Add a description..."
              rows={1}
              className="block min-h-[60px] w-full resize-y rounded-lg border-2 border-transparent bg-secondary px-4 py-3.5 text-base font-medium text-foreground transition-colors outline-hidden placeholder:text-muted-foreground/70 focus:border-info"
            />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" onClick={() => setImportOpen(true)} className={pill}>
                <Plus className="size-4" strokeWidth={2.5} />
                Import
              </button>
              <button
                type="button"
                aria-expanded={assistOpen}
                onClick={() => setAssistOpen((value) => !value)}
                className={pill}
              >
                <Sparkles className="size-4" />
                Smart Assist
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-4 text-sm font-semibold">
                Suggestions
                <Switch checked={suggestions} onCheckedChange={setSuggestions} />
              </label>
              <button
                type="button"
                aria-label="Search cards"
                className={`${roundButton} bg-secondary text-muted-foreground hover:bg-secondary-strong hover:text-foreground`}
              >
                <Search className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Swap terms and definitions"
                title="Swap terms and definitions"
                onClick={() =>
                  setCards((prev) =>
                    prev.map((card) => ({ ...card, term: card.definition, definition: card.term })),
                  )
                }
                className={`${roundButton} bg-secondary text-muted-foreground hover:bg-secondary-strong hover:text-foreground`}
              >
                <ArrowLeftRight className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Keyboard shortcuts"
                className={`${roundButton} bg-secondary text-foreground hover:bg-secondary-strong`}
              >
                <Keyboard className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Clear this set"
                title="Clear this set"
                onClick={() => setResetOpen(true)}
                className={`${roundButton} bg-destructive-strong text-destructive-foreground hover:bg-destructive`}
              >
                <Trash2 className="size-5" />
              </button>
            </div>
          </div>

          <ol className="mt-6 space-y-6">
            {cards.map((card, index) => (
              <CardEditor
                key={card.id}
                card={card}
                index={index}
                canDelete={cards.length > 2}
                dragging={draggingId === card.id}
                onChange={(patch) =>
                  setCards((prev) =>
                    prev.map((item) => (item.id === card.id ? { ...item, ...patch } : item)),
                  )
                }
                onDelete={() => setCards((prev) => prev.filter((item) => item.id !== card.id))}
                onMove={(direction) => setCards((prev) => moveItem(prev, index, index + direction))}
                onDragStart={() => setDraggingId(card.id)}
                onDragOverCard={() => dragOver(card.id)}
                onDragEnd={() => setDraggingId(null)}
              />
            ))}
          </ol>

          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={addCard}
              className="inline-flex h-14 items-center rounded-full bg-secondary px-9 text-base font-bold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
            >
              Add a card
            </button>
          </div>
        </main>
      )}

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImport={importCards} />
      <SmartAssistPanel open={assistOpen} onClose={() => setAssistOpen(false)} />

      <ManageAccessDialog
        open={accessOpen}
        onOpenChange={setAccessOpen}
        value={access}
        onSave={setAccess}
      />

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="rounded-2xl border-0 bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Clear this set?</AlertDialogTitle>
            <AlertDialogDescription className="text-foreground/80">
              The title, description and every card you have typed will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full border-0 bg-secondary-strong text-foreground hover:bg-secondary-strong/80 hover:text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={reset}
              className="rounded-full bg-destructive-strong text-destructive-foreground hover:bg-destructive"
            >
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
