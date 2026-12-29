import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { AppHeader } from "@/components/home/app-header";
import { SidebarNav } from "@/components/home/app-sidebar";
import { HomeFeed } from "@/components/home/home-feed";
import { FlashcardsIcon } from "@/components/home/icons";
import { JumpBackCarousel, type StudySet } from "@/components/home/jump-back-carousel";
import { StudyWithFriends } from "@/components/home/study-with-friends";
import { MobileNav } from "@/components/home/mobile-nav";
import { recentsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { api, type CardProgressDetail } from "@/lib/api";
import { Folder } from "lucide-react";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "Home | Studymate" },
      {
        name: "description",
        content:
          "Jump back into your flashcard sets, see recent study material and study with friends.",
      },
      { property: "og:title", content: "Home | Quizlet" },
      {
        property: "og:description",
        content:
          "Jump back into your flashcard sets, see recent study material and study with friends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const toJumpBack = async (
  item: { id: string; title: string; cardCount: number },
  getProgress: (id: string) => Promise<CardProgressDetail[]>,
): Promise<StudySet> => {
  try {
    const progress = await getProgress(item.id);
    // Count cards that have been reviewed at least once
    const reviewed = progress.filter((p) => p.reviewCount > 0).length;

    // Count cards that are due for review (includes new cards that have never been reviewed)
    const now = Date.now();
    const dueCount = progress.filter((p) => {
      // New cards (never reviewed) are considered "due"
      if (p.status === "new") return true;
      // Cards with dueAt in the past are due
      return p.dueAt && p.dueAt <= now;
    }).length;

    return {
      id: item.id,
      title: item.title,
      reviewed,
      total: item.cardCount,
      dueCount,
    };
  } catch (error) {
    console.error(`Failed to fetch progress for set ${item.id}:`, error);
    // Fallback to 0 if progress fetch fails
    return {
      id: item.id,
      title: item.title,
      reviewed: 0,
      total: item.cardCount,
      dueCount: 0,
    };
  }
};

function RecentBody({ item }: { item: (typeof recents)[number] }) {
  return (
    <>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          item.kind === "set"
            ? "bg-secondary text-info"
            : "border border-border bg-card text-muted-foreground",
        )}
      >
        {item.kind === "set" ? (
          <FlashcardsIcon className="size-5.5" />
        ) : (
          <Folder className="size-5.5" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm leading-5 font-semibold">{item.title}</span>
        <span className="block truncate text-sm leading-5 font-semibold text-foreground/85">
          {item.meta}
        </span>
      </span>
    </>
  );
}

function Index() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { data: recents = [] } = useQuery(recentsQuery);
  const [jumpBackSets, setJumpBackSets] = useState<StudySet[]>([]);
  const [isLoadingProgress, setIsLoadingProgress] = useState(true);

  // Fetch progress for all recent sets
  useEffect(() => {
    const fetchProgress = async () => {
      setIsLoadingProgress(true);
      try {
        const setsWithProgress = await Promise.all(
          recents.map((item) => toJumpBack(item, api.getSetProgress)),
        );
        setJumpBackSets(setsWithProgress);
      } catch (error) {
        console.error("Failed to fetch progress for recent sets:", error);
        // Fallback to sets without progress
        setJumpBackSets(
          recents.map((item) => ({
            id: item.id,
            title: item.title,
            reviewed: 0,
            total: item.cardCount,
            dueCount: 0,
          })),
        );
      } finally {
        setIsLoadingProgress(false);
      }
    };

    if (recents.length > 0) {
      fetchProgress();
    } else {
      setJumpBackSets([]);
      setIsLoadingProgress(false);
    }
  }, [recents]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader
        onToggleSidebar={() => setCollapsed((value) => !value)}
        onOpenMobileNav={() => setMobileNavOpen(true)}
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
        <div className="mx-auto w-full max-w-[1000px] px-4 pt-10 pb-20 sm:px-8">
          <section aria-labelledby="jump-back-in">
            <h1 id="jump-back-in" className="mb-4 text-xl leading-7 font-bold">
              Jump back in
            </h1>
            {isLoadingProgress ? (
              <p className="text-base font-semibold text-muted-foreground">
                Loading your progress...
              </p>
            ) : jumpBackSets.length > 0 ? (
              <JumpBackCarousel sets={jumpBackSets} />
            ) : (
              <p className="text-base font-semibold text-muted-foreground">
                Study a set to see it here.
              </p>
            )}
          </section>

          <section aria-labelledby="recents" className="mt-12">
            <h2 id="recents" className="mb-5 text-xl leading-7 font-bold">
              Recents
            </h2>
            {recents.length > 0 ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {recents.map((item) => {
                  const recent = {
                    id: item.id,
                    title: item.title,
                    meta: `${item.cardCount} cards • by you`,
                    kind: "set" as const,
                  };
                  return (
                    <li key={item.id}>
                      <Link
                        to="/study/$setId"
                        params={{ setId: item.id }}
                        className="flex w-full items-center gap-4 rounded-xl p-2 text-left transition-colors outline-hidden hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <RecentBody item={recent} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-base font-semibold text-muted-foreground">
                No recent study activity yet.
              </p>
            )}
          </section>

          <section aria-labelledby="study-with-friends" className="mt-12">
            <h2 id="study-with-friends" className="mb-4 text-sm leading-5 font-semibold">
              Study with friends
            </h2>
            <StudyWithFriends />
          </section>

          <HomeFeed />

          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 text-sm font-semibold text-muted-foreground">
            <nav aria-label="Footer" className="flex flex-wrap gap-6">
              <Link
                to="/"
                className="rounded-sm outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                About
              </Link>
              <a
                href="https://quizlet.com/privacy"
                target="_blank"
                rel="noreferrer"
                className="rounded-sm outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                Privacy
              </a>
              <a
                href="https://quizlet.com/tos"
                target="_blank"
                rel="noreferrer"
                className="rounded-sm outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                Terms
              </a>
            </nav>
            <span>English (USA)</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
