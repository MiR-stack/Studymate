import type { ComponentType, SVGProps } from "react";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";
import { Bell, Book, Folder, House, ListChecks, Speech, Users, UsersRound } from "lucide-react";

import { cn } from "@/lib/utils";
import { FlashcardsIcon } from "./icons";

type NavItem = {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  to?: "/home" | "/flashcards";
  /** The library section this item opens. */
  tab?: "folders";
  badge?: number;
};

const mainItems: NavItem[] = [
  { label: "Home", icon: House, to: "/home" },
  { label: "Study groups", icon: UsersRound },
  { label: "Notifications", icon: Bell, badge: 6 },
];

const libraryItems: NavItem[] = [
  { label: "Flashcards", icon: FlashcardsIcon, to: "/flashcards" },
  { label: "Activities", icon: Speech },
  { label: "Classes", icon: Users },
  { label: "Folders", icon: Folder, to: "/flashcards", tab: "folders" },
  { label: "Practice Tests", icon: ListChecks },
  { label: "Expert Solutions", icon: Book },
];

function NavButton({
  item,
  collapsed,
  active,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
}) {
  const Icon = item.icon;
  const className = cn(
    "flex h-10 w-full items-center gap-3.5 rounded-lg px-2.5 text-left text-sm font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
    active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent/70",
    active && item.to !== "/home" && "bg-secondary text-info",
  );
  const shared = {
    className,
    ...(active ? { "aria-current": "page" as const } : {}),
    ...(collapsed ? { "aria-label": item.label, title: item.label } : {}),
  };
  const content = (
    <>
      <span className="relative shrink-0">
        <Icon className="size-5.5" strokeWidth={2} />
        {item.badge ? (
          <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] leading-none font-bold text-destructive-foreground">
            {item.badge}
          </span>
        ) : null}
      </span>
      {collapsed ? null : <span className="truncate">{item.label}</span>}
    </>
  );
  return (
    <li>
      {item.to === "/flashcards" ? (
        <Link
          to="/flashcards"
          search={{ tab: item.tab }}
          activeOptions={{ exact: true, includeSearch: true, explicitUndefined: true }}
          {...shared}
        >
          {content}
        </Link>
      ) : item.to ? (
        <Link to={item.to} {...shared}>
          {content}
        </Link>
      ) : (
        <button type="button" {...shared}>
          {content}
        </button>
      )}
    </li>
  );
}

export function SidebarNav({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = useSearch({ strict: false });
  // A library item is current only on its own section, or inside one of its folders.
  const isActive = (item: NavItem) =>
    item.to === "/flashcards"
      ? (pathname === "/flashcards" && search.tab === item.tab) ||
        (item.tab === "folders" && pathname.startsWith("/folders/"))
      : item.to === pathname;
  return (
    <nav aria-label="Main" className="flex flex-col px-4 py-4">
      <ul className="space-y-1">
        {mainItems.map((item) => (
          <NavButton
            key={item.label}
            item={item}
            collapsed={collapsed}
            active={isActive(item)}
          />
        ))}
      </ul>
      <div className="my-6 h-0.5 rounded-full bg-accent" />
      {collapsed ? null : (
        <h2 className="mb-4 px-2 text-sm font-semibold text-foreground">Your library</h2>
      )}
      <ul className="space-y-1">
        {libraryItems.map((item) => (
          <NavButton
            key={item.label}
            item={item}
            collapsed={collapsed}
            active={isActive(item)}
          />
        ))}
      </ul>
      <div className="my-6 h-0.5 rounded-full bg-accent" />
      {collapsed ? null : (
        <h2 className="px-2 text-sm font-semibold text-foreground">Pinned</h2>
      )}
    </nav>
  );
}
