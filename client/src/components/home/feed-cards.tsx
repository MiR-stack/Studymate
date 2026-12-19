import { useEffect, useState, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, EllipsisVertical, EyeOff } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FeedSet } from "@/lib/home-feed";
import { cn } from "@/lib/utils";
import { FlashcardsIcon } from "./icons";

const actionBase =
  "inline-flex h-10 w-full items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
/** The filled button used for a card's main action. */
export const primaryAction = cn(actionBase, "bg-primary text-primary-foreground hover:bg-primary-hover");
/** The quieter grey button used for suggestions. */
export const quietAction = cn(actionBase, "bg-secondary-strong text-foreground hover:bg-secondary-strong/80");

export function HideMenu({ name, onHide }: { name: string; onHide: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`More options for ${name}`}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <EllipsisVertical className="size-5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[200px] rounded-2xl border-border bg-popover p-2 shadow-xl">
        <DropdownMenuItem
          onSelect={onHide}
          className="h-10 cursor-pointer gap-3 rounded-lg px-3 text-sm font-semibold focus:bg-accent focus:text-accent-foreground"
        >
          <EyeOff className="size-5" />
          Hide this
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function FeedSection({
  id,
  label,
  title,
  menu,
  children,
}: {
  id: string;
  label: string;
  title?: string;
  menu?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {title ? <p className="text-sm leading-5 font-semibold text-muted-foreground">{label}</p> : null}
          <h2
            id={id}
            className={cn("truncate", title ? "text-base leading-6 font-bold" : "text-sm leading-5 font-semibold")}
          >
            {title ?? label}
          </h2>
        </div>
        {menu}
      </div>
      {children}
    </section>
  );
}

export function FeatureCard({
  icon,
  title,
  description,
  action,
  art,
  menu,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action: ReactNode;
  art?: ReactNode;
  menu?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid gap-6 rounded-[20px] border-2 border-border/60 bg-card p-5",
        art && "md:grid-cols-[minmax(0,1fr)_minmax(0,370px)]",
      )}
    >
      <div className="flex min-w-0 flex-col">
        <div className="flex min-h-10 items-start justify-between">
          <span className="flex size-10 items-center justify-start text-card-foreground">{icon}</span>
          {menu}
        </div>
        <h3 className="mt-4 text-xl leading-7 font-bold text-card-foreground">{title}</h3>
        {description ? <p className="mt-2 text-base leading-6 text-foreground/85">{description}</p> : null}
        <div className={cn("mt-8", art ? "md:mt-auto md:pt-6" : "sm:max-w-[260px]")}>{action}</div>
      </div>
      {art}
    </div>
  );
}

const arrow =
  "absolute top-1/2 z-20 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-secondary text-foreground shadow-lg transition-[opacity,transform,background-color] duration-300 outline-hidden hover:bg-primary focus-visible:ring-2 focus-visible:ring-ring active:scale-90";
const hiddenArrow = "pointer-events-none scale-75 opacity-0";

export function SetsCarousel({ sets, label }: { sets: FeedSet[]; label: string }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(sets.length > 1);

  useEffect(() => {
    if (!emblaApi) return;
    const sync = () => {
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    sync();
    emblaApi.on("select", sync).on("reInit", sync);
    return () => {
      emblaApi.off("select", sync).off("reInit", sync);
    };
  }, [emblaApi]);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="relative">
      <div ref={emblaRef} className="overflow-hidden">
        <ul className="-ml-4 flex touch-pan-y">
          {sets.map((set) => (
            <li key={set.title} className="min-w-0 flex-[0_0_78%] pl-4 sm:flex-[0_0_320px]">
              <button
                type="button"
                onClick={() => toast(`${set.title} can't be opened yet`)}
                className="flex h-[176px] w-full flex-col rounded-[20px] border-2 border-border/60 bg-card p-5 text-left transition-colors outline-hidden hover:border-border focus-visible:ring-2 focus-visible:ring-ring"
              >
                <FlashcardsIcon className="size-7 text-muted-foreground" />
                <span className="mt-auto line-clamp-2 text-base leading-6 font-bold text-card-foreground">
                  {set.title}
                </span>
                <span className="mt-1 truncate text-sm leading-5 font-semibold text-foreground/85">
                  {set.cards} cards • by {set.author}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-linear-to-l from-background to-transparent transition-opacity duration-300 sm:w-24",
          canNext ? "opacity-100" : "opacity-0",
        )}
      />
      <button
        type="button"
        aria-label={`Previous: ${label}`}
        tabIndex={canPrev ? 0 : -1}
        onClick={() => emblaApi?.scrollPrev()}
        className={cn(arrow, "-left-3 sm:-left-5", !canPrev && hiddenArrow)}
      >
        <ChevronLeft className="size-6" />
      </button>
      <button
        type="button"
        aria-label={`Next: ${label}`}
        tabIndex={canNext ? 0 : -1}
        onClick={() => emblaApi?.scrollNext()}
        className={cn(arrow, "right-0", !canNext && hiddenArrow)}
      >
        <ChevronRight className="size-6" />
      </button>
    </div>
  );
}
