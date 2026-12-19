import { Link } from "@tanstack/react-router";
import { Folder, Menu, Plus, Search, Sparkles, UsersRound } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccountMenu } from "./account-menu";
import { FlashcardsIcon, LogoMark } from "./icons";

const itemClass =
  "h-10 cursor-pointer gap-4 rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground [&_svg]:size-5.5 [&>svg]:size-5.5";

const iconButton =
  "size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function AppHeader({
  onToggleSidebar,
  onOpenMobileNav,
  searchPlaceholder = "Search for study guides",
  showAsk = true,
}: {
  /** Omit on pages without a side menu: the menu button then opens the drawer at every size. */
  onToggleSidebar?: () => void;
  onOpenMobileNav: () => void;
  searchPlaceholder?: string;
  showAsk?: boolean;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center gap-3 bg-background px-3 sm:gap-6 sm:px-4">
      <div className="flex shrink-0 items-center gap-1 lg:w-[calc(232px-1rem)]">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onOpenMobileNav}
          className={`${iconButton} inline-flex ${onToggleSidebar ? "lg:hidden" : ""}`}
        >
          <Menu className="size-6" />
        </button>
        {onToggleSidebar ? (
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={onToggleSidebar}
            className={`${iconButton} hidden lg:inline-flex`}
          >
            <Menu className="size-6" />
          </button>
        ) : null}
        <Link to="/home" aria-label="Home" className="flex size-10 items-center justify-center">
          <LogoMark className="size-7 text-foreground" />
        </Link>
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        <div className="flex h-10 w-full max-w-[604px] items-center gap-2 rounded-lg bg-secondary pr-1.5 pl-4 transition-shadow focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-5 shrink-0 text-foreground" strokeWidth={2.25} />
          <input
            type="search"
            suppressHydrationWarning
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-foreground outline-hidden placeholder:text-muted-foreground"
          />
          {showAsk ? (
          <button
            type="button"
            className="hidden h-8 shrink-0 items-center gap-1.5 rounded-full border-2 border-primary bg-background px-3 text-sm font-semibold text-foreground transition-colors hover:bg-primary/20 sm:inline-flex"
          >
            <Sparkles className="size-4" />
            Ask Quizlet
          </button>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Create"
              className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[background-color,transform] outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:rotate-45"
            >
              <Plus className="size-6" strokeWidth={2.25} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-[200px] rounded-2xl border-border bg-popover p-2 shadow-xl"
          >
            <DropdownMenuItem asChild className={itemClass}>
              <Link to="/create-set">
                <FlashcardsIcon />
                Flashcard set
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={itemClass}>
              <Link to="/flashcards" search={{ tab: "folders" }}>
                <Folder />
                Folder
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem className={itemClass}>
              <UsersRound />
              Study group
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <AccountMenu />
      </div>
    </header>
  );
}
