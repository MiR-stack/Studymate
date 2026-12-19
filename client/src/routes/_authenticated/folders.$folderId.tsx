import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, ChevronsUpDown, Ellipsis, Folder as FolderIcon, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { AddSetsDialog, StudyFolderDialog } from "@/components/folders/folder-dialogs";
import { AppHeader } from "@/components/home/app-header";
import { SidebarNav } from "@/components/home/app-sidebar";
import { FlashcardsIcon } from "@/components/home/icons";
import { MobileNav } from "@/components/home/mobile-nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import {
  folderSets,
  folderSortLabel,
  toFolder,
  type FolderSort,
} from "@/lib/folders";
import { toLibrarySet } from "@/lib/library";
import { folderQuery, queryKeys } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/folders/$folderId")({
  loader: async ({ params, context }) => {
    try {
      const folder = await context.queryClient.ensureQueryData(folderQuery(params.folderId));
      return { name: folder.name };
    } catch {
      throw notFound();
    }
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} folder | Quizlet` : "Folder | Quizlet";
    const description = loaderData
      ? `The flashcard sets in your ${loaderData.name} folder, ready to study together.`
      : "A folder of flashcard sets.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: FolderPage,
  errorComponent: () => <Message text="This folder couldn't be opened." />,
  notFoundComponent: () => <Message text="This folder doesn't exist." />,
});

function Message({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center text-foreground">
      <p className="text-xl font-semibold">{text}</p>
      <Link
        to="/flashcards"
        search={{ tab: "folders" }}
        className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
      >
        Back to your folders
      </Link>
    </div>
  );
}

const sortOptions: FolderSort[] = ["recent", "alphabetical"];

const menuItem =
  "h-10 cursor-pointer justify-between rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground";
const menuContent = "w-[220px] rounded-2xl border-border bg-popover p-2 shadow-xl";
const roundButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function Dot() {
  return <span aria-hidden className="mx-2.5 inline-block size-1 rounded-full bg-current align-middle" />;
}

function FolderPage() {
  const { folderId } = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: apiFolder } = useQuery(folderQuery(folderId));
  const folder = apiFolder ? toFolder(apiFolder) : undefined;
  const librarySets = (apiFolder?.sets ?? []).map((set) =>
    toLibrarySet({
      id: set.id,
      title: set.title,
      cardCount: set.cardCount,
      updatedAt: set.updatedAt,
    }),
  );
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sort, setSort] = useState<FolderSort>("recent");
  const [query, setQuery] = useState("");
  const [studyOpen, setStudyOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const removeSet = useMutation({
    mutationFn: (setId: string) => api.removeSetFromFolder(folderId, setId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.folder(folderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.folders });
    },
  });
  const removeFolder = useMutation({
    mutationFn: () => api.deleteFolder(folderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.folders });
    },
  });

  if (!folder) return <Message text="This folder doesn't exist." />;

  const visible = folderSets(folder, librarySets, sort, query);
  const hasCards = librarySets.some((set) => set.terms > 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader
        onToggleSidebar={() => setCollapsed((value) => !value)}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        searchPlaceholder="Find it faster with a search"
      />

      <aside
        className={cn(
          "fixed top-16 bottom-0 left-0 z-30 hidden overflow-x-hidden overflow-y-auto bg-background transition-[width] duration-300 ease-out lg:block",
          collapsed ? "w-[76px]" : "w-[232px]",
        )}
      >
        <SidebarNav collapsed={collapsed} />
      </aside>

      <MobileNav open={mobileNavOpen} onOpenChange={setMobileNavOpen} />

      <main
        className={cn(
          "pt-16 transition-[padding] duration-300 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[232px]",
        )}
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 pb-40 sm:px-8 lg:px-12">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5">
            <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-card sm:size-[100px]">
              <FolderIcon className="size-10 sm:size-14" strokeWidth={1.75} />
            </span>
            <h1 className="truncate text-3xl leading-10 font-bold sm:text-4xl">{folder.name}</h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Folder options"
                  className={cn(roundButton, "bg-secondary hover:bg-secondary-strong")}
                >
                  <Ellipsis className="size-6" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className={menuContent}>
                <DropdownMenuItem onSelect={() => setAddOpen(true)} className={menuItem}>
                  Add sets
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    void removeFolder.mutateAsync().then(() => {
                      toast(`${folder.name} was deleted`);
                      void navigate({ to: "/flashcards", search: { tab: "folders" } });
                    });
                  }}
                  className={cn(menuItem, "text-destructive focus:text-destructive")}
                >
                  Delete folder
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-12 flex flex-wrap gap-2">
            <span className="inline-flex h-10 items-center rounded-full border-2 border-foreground px-4 text-sm font-semibold">
              All
            </span>
            <button
              type="button"
              onClick={() => toast("Tags aren't available yet")}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-5" />
              Tag
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Sort: ${folderSortLabel[sort]}`}
                  className="-ml-4 inline-flex h-10 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {folderSortLabel[sort]}
                  <ChevronsUpDown className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={8} className={menuContent}>
                {sortOptions.map((option) => (
                  <DropdownMenuItem key={option} onSelect={() => setSort(option)} className={menuItem}>
                    {folderSortLabel[option]}
                    {option === sort ? <Check className="size-4" /> : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <label className="flex h-14 w-full items-center gap-3 rounded-lg border-2 border-transparent bg-secondary px-5 transition-colors focus-within:border-info sm:w-[368px]">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search this folder"
                placeholder="Search this folder"
                className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground"
              />
              <Search className="size-5 shrink-0 text-foreground" strokeWidth={2.25} />
            </label>
          </div>

          {visible.length > 0 ? (
            <ul className="mt-8 space-y-2">
              {visible.map((set) => (
                <li
                  key={set.id}
                  className="-mx-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-card"
                >
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary",
                      set.draft ? "text-muted-foreground/60" : "text-info",
                    )}
                  >
                    <FlashcardsIcon className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      to="/study/$setId"
                      params={{ setId: set.id }}
                      className="block truncate rounded-sm text-base leading-6 font-semibold outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {set.title}
                    </Link>
                    <p className="truncate text-sm leading-6 font-semibold text-foreground/90">
                      {set.draft ? "Draft" : "Flashcard set"}
                      <Dot />
                      {set.terms} terms
                      <Dot />
                      by you
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`More options for ${set.title}`}
                        className={cn(roundButton, "hover:bg-secondary")}
                      >
                        <Ellipsis className="size-6" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={8} className={menuContent}>
                      <DropdownMenuItem
                        onSelect={() => removeSet.mutate(set.id)}
                        className={menuItem}
                      >
                        Remove from folder
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-16 text-center text-base font-semibold text-muted-foreground">
              {folder.setIds.length === 0
                ? "This folder is empty. Add sets to start studying."
                : "No sets in this folder match your search."}
            </p>
          )}
        </div>
      </main>

      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4 transition-[padding] duration-300 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[232px]",
        )}
      >
        <div className="pointer-events-auto grid w-full max-w-[600px] grid-cols-[2fr_3fr] gap-3 rounded-[40px] bg-card p-3 shadow-2xl sm:gap-5 sm:p-5">
          <button
            type="button"
            disabled={!hasCards}
            onClick={() => setStudyOpen(true)}
            className="inline-flex h-[60px] min-w-0 items-center justify-center rounded-full bg-secondary text-lg font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-secondary"
          >
            Study
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-[60px] min-w-0 items-center justify-center gap-2.5 rounded-full bg-primary text-lg font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-6 shrink-0" />
            <span className="truncate">Add sets</span>
          </button>
        </div>
      </div>

      <StudyFolderDialog folder={folder} open={studyOpen} onOpenChange={setStudyOpen} />
      <AddSetsDialog folder={folder} open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
