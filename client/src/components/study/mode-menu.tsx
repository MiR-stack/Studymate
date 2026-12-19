import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  CircleDashed,
  FileText,
  Gem,
  Grid3x3,
  Layers,
  Rocket,
  SquareStack,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MatchIcon } from "@/components/match/match-icon";
import { TestIcon } from "@/components/test/test-icon";

type Mode = "Flashcards" | "Learn" | "Test" | "Match";

const routeFor = (label: string) =>
  label === "Flashcards"
    ? "/study/$setId"
    : label === "Learn"
      ? "/learn/$setId"
      : label === "Test"
        ? "/test/$setId"
        : label === "Match"
          ? "/match/$setId"
          : null;

const modes: { label: string; icon: LucideIcon }[] = [
  { label: "Flashcards", icon: SquareStack },
  { label: "Learn", icon: CircleDashed },
  { label: "Test", icon: FileText },
  { label: "Blocks", icon: Grid3x3 },
  { label: "Blast", icon: Rocket },
  { label: "Match", icon: Layers },
  { label: "Charms", icon: Gem },
];

const item =
  "h-[50px] cursor-pointer gap-5 rounded-lg px-4 text-[15px] font-semibold text-foreground focus:bg-accent focus:text-foreground";

export function ModeMenu({ current, setId }: { current: Mode; setId: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Study mode: ${current}`}
          className="group inline-flex h-12 items-center gap-3 rounded-lg px-3 text-lg font-semibold text-foreground transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {current === "Test" ? (
            <TestIcon className="size-6" />
          ) : current === "Match" ? (
            <MatchIcon className="size-7" />
          ) : current === "Learn" ? (
            <CircleDashed className="size-6 text-primary" strokeWidth={3} />
          ) : (
            <SquareStack className="size-6 fill-primary text-info" />
          )}
          <span className="hidden sm:inline">{current}</span>
          <ChevronDown
            className="size-5 transition-transform duration-200 group-data-[state=open]:rotate-180"
            strokeWidth={2.5}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-[300px] rounded-3xl border-secondary-strong bg-popover p-0 py-2 shadow-2xl"
      >
        <div className="px-3">
          {modes
            .filter((mode) => mode.label !== current)
            .map(({ label, icon: Icon }) => {
              const content = (
                <>
                  <Icon className="size-6! fill-primary/60 text-info" />
                  {label}
                </>
              );
              const to = routeFor(label);
              return to ? (
                <DropdownMenuItem key={label} asChild className={item}>
                  <Link to={to} params={{ setId }}>
                    {content}
                  </Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  key={label}
                  onSelect={() => toast(`${label} isn't available yet`)}
                  className={item}
                >
                  {content}
                </DropdownMenuItem>
              );
            })}
        </div>
        <DropdownMenuSeparator className="my-2 bg-secondary-strong/70" />
        <div className="px-3">
          <DropdownMenuItem asChild className={item}>
            <Link to="/home">Home</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={item}>
            <Link to="/flashcards">Search</Link>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
