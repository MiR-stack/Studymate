import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronsUpDown, Ellipsis, Search } from "lucide-react";

import { AppHeader } from "@/components/home/app-header";
import { SidebarNav } from "@/components/home/app-sidebar";
import { FlashcardsIcon } from "@/components/home/icons";
import { MobileNav } from "@/components/home/mobile-nav";
import { FoldersTab } from "@/components/folders/folders-tab";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  filterSets,
  isLibraryShow,
  libraryShowLabel,
  toLibrarySet,
  type LibraryShow,
} from "@/lib/library";
import { setsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const title = "Your library | Quizlet";
const description = "Find, search and open the flashcard sets, folders and classes in your library.";

type LibrarySearch = {
  tab?: string | undefined;
  show?: string | undefined;
  q?: string | undefined;
};

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined);

export const Route = createFileRoute("/_authenticated/flashcards")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch => ({
    tab: text(search["tab"]),
    show: text(search["show"]),
    q: text(search["q"]),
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
  component: LibraryPage,
});

const tabs = [
  { id: "flashcards", label: "Flashcards" },
  { id: "activities", label: "Activities" },
  { id: "classes", label: "Classes" },
  { id: "folders", label: "Folders" },
  { id: "practice-tests", label: "Practice tests" },
  { id: "expert-solutions", label: "Expert solutions" },
];

const showOptions: LibraryShow[] = ["all", "created", "drafts"];

function Dot() {
  return <span aria-hidden className="mx-2.5 inline-block size-1 rounded-full bg-current align-middle" />;
}

function LibraryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [query, setQuery] = useState(search.q ?? "");
  const { data: apiSets = [] } = useQuery(setsQuery(search.q));
  const sets = apiSets.map(toLibrarySet);

  const activeTab = tabs.find((tab) => tab.id === search.tab) ?? tabs[0];
  const show: LibraryShow = isLibraryShow(search.show) ? search.show : "all";
  const visible = filterSets(sets, show, query);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader
        onToggleSidebar={() => setCollapsed((value) => !value)}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        searchPlaceholder="Search for a question"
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
        <div className="mx-auto w-full max-w-[1600px] px-4 pt-10 pb-20 sm:px-8 lg:px-12">
          <h1 className="px-2 text-3xl leading-10 font-bold sm:text-4xl">Your library</h1>

          <nav aria-label="Library sections" className="mt-12 flex flex-wrap gap-2 px-2">
            {tabs.map((tab) => {
              const active = tab.id === activeTab?.id;
              return (
                <Link
                  key={tab.id}
                  to="/flashcards"
                  search={{ ...search, tab: tab.id === "flashcards" ? undefined : tab.id }}
                  {...(active ? { "aria-current": "page" as const } : {})}
                  className={cn(
                    "inline-flex h-10 items-center rounded-full border-2 px-4 text-sm font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-foreground text-foreground"
                      : "border-transparent bg-secondary text-foreground hover:bg-secondary-strong",
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          {activeTab?.id === "flashcards" ? (
            <>
              <div className="mt-14 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-secondary py-4 pr-4 pl-5">
                <FlashcardsIcon className="size-7 shrink-0 text-info" />
                <p className="truncate text-base font-semibold">Create a flashcard set</p>
                <Link
                  to="/create-set"
                  className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Create
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Show: ${libraryShowLabel[show]}`}
                      className="inline-flex h-10 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {libraryShowLabel[show]}
                      <ChevronsUpDown className="size-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    sideOffset={8}
                    className="w-[200px] rounded-2xl border-border bg-popover p-2 shadow-xl"
                  >
                    {showOptions.map((option) => (
                      <DropdownMenuItem
                        key={option}
                        onSelect={() =>
                          void navigate({
                            to: ".",
                            search: (prev) => ({ ...prev, show: option === "all" ? undefined : option }),
                            replace: true,
                          })
                        }
                        className="h-10 cursor-pointer justify-between rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground"
                      >
                        {libraryShowLabel[option]}
                        {option === show ? <Check className="size-4" /> : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <label className="flex h-14 w-full items-center gap-3 rounded-lg border-2 border-transparent bg-secondary pr-5 pl-5 transition-colors focus-within:border-info sm:w-1/2">
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuery(value);
                      void navigate({
                        to: ".",
                        search: (prev) => ({ ...prev, q: value.trim() === "" ? undefined : value }),
                        replace: true,
                      });
                    }}
                    aria-label="Search flashcards"
                    placeholder="Search flashcards"
                    className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground"
                  />
                  <Search className="size-5 shrink-0 text-foreground" strokeWidth={2.25} />
                </label>
              </div>

              {visible.length > 0 ? (
                <ul className="mt-10 space-y-2">
                  {visible.map((set) => (
                    <li
                      key={set.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-card"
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
                          {set.draft ? "Draft" : `${set.terms} terms`}
                          <Dot />
                          {set.draft ? `${set.terms} terms` : "by you"}
                          <Dot />
                          Recent activity on {set.lastActivity}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`More options for ${set.title}`}
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Ellipsis className="size-6" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-16 text-center text-base font-semibold text-muted-foreground">
                  {sets.length === 0
                    ? "You have no flashcard sets yet. Create one to start studying."
                    : "No flashcard sets match your search."}
                </p>
              )}
            </>
          ) : activeTab?.id === "folders" ? (
            <FoldersTab />
          ) : (
            <p className="mt-20 text-center text-base font-semibold text-muted-foreground">
              Nothing in {activeTab?.label} yet.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
