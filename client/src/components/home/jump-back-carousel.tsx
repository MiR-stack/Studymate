import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { ChevronLeft, ChevronRight, Dna, EllipsisVertical, PieChart, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { LogoMark } from "./icons";

export type StudySet = {
  id: string;
  title: string;
  reviewed: number;
  total: number;
  dueCount?: number; // Number of cards due for review
};

function DueReviewCard({ totalDueCards }: { totalDueCards: number }) {
  const navigate = useNavigate();

  return (
    <article
      onClick={() => navigate({ to: "/study/due-review" })}
      className="relative h-[206px] cursor-pointer overflow-hidden rounded-[20px] border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-primary/5 to-background px-6 pt-8 pb-6 transition-all hover:border-primary/60 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary/20">
            <Clock className="h-6 w-6 text-primary" />
          </div>
          <h3 className="text-xl leading-7 font-bold text-card-foreground">Review Due Cards</h3>
        </div>
      </div>

      <div className="mt-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border-2 border-primary/30">
          <span className="text-3xl font-bold text-primary">{totalDueCards}</span>
        </div>
      </div>

      <p className="mt-3 text-sm leading-5 font-semibold text-foreground/85">
        {totalDueCards} {totalDueCards === 1 ? "card" : "cards"} ready for review
      </p>

      <div className="mt-3.5 inline-flex h-10 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring">
        Start Review
      </div>

      {/* Decorative artwork */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-6 bottom-6 hidden h-[80px] w-[80px] sm:block"
      >
        <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl" />
        <div className="absolute inset-2 rounded-full bg-primary/20" />
      </div>
    </article>
  );
}

function SetArtwork() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-6 bottom-0 hidden h-[124px] w-[210px] sm:block"
    >
      <div className="absolute inset-0 rounded-tl-[44px] rounded-tr-[20px] bg-linear-to-br from-illo-deep via-primary/50 to-illo-teal" />
      <div className="absolute top-[68px] -left-6 flex h-[110px] w-20 -rotate-[24deg] items-start justify-center rounded-xl bg-illo-deep pt-5 shadow-lg">
        <PieChart className="size-8 text-primary/70" />
      </div>
      <div className="absolute top-9 left-6 flex h-[120px] w-[84px] -rotate-[14deg] items-start justify-center rounded-xl bg-illo-deep pt-4 shadow-lg">
        <Dna className="size-11 text-primary" strokeWidth={2.25} />
      </div>
      <div className="absolute top-[19px] left-[90px] flex h-[140px] w-[102px] flex-col items-center rounded-xl border-2 border-illo-deep bg-background pt-4 shadow-xl">
        <LogoMark className="size-14 text-primary" />
        <span className="mt-2 h-1.5 w-16 rounded-full bg-primary" />
        <span className="mt-2 h-1.5 w-12 rounded-full bg-primary" />
      </div>
    </div>
  );
}

function SetCard({ set }: { set: StudySet }) {
  const percent = set.total > 0 ? (set.reviewed / set.total) * 100 : 0;
  return (
    <article className="relative h-[206px] overflow-hidden rounded-[20px] border-2 border-border/60 bg-card px-6 pt-8 pb-6 transition-colors hover:border-border">
      <div className="flex items-start justify-between gap-4">
        <h3 className="truncate text-xl leading-7 font-bold text-card-foreground">{set.title}</h3>
        <button
          type="button"
          aria-label={`More options for ${set.title}`}
          className="-mt-1 -mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-card-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring sm:mr-4"
        >
          <EllipsisVertical className="size-5" />
        </button>
      </div>
      <div
        role="progressbar"
        aria-label={`${set.title} progress`}
        aria-valuemin={0}
        aria-valuemax={set.total}
        aria-valuenow={set.reviewed}
        className="mt-5 h-4 w-full max-w-[294px] overflow-hidden rounded-full bg-secondary"
      >
        <div className="h-full min-w-4 rounded-full bg-info" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-3 text-sm leading-5 font-semibold text-foreground/85">
        {set.reviewed}/{set.total} cards reviewed
      </p>
      <Link
        to="/study/$setId"
        params={{ setId: set.id }}
        className="mt-3.5 inline-flex h-10 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
      >
        Continue
      </Link>
      <SetArtwork />
    </article>
  );
}

const arrowClass =
  "absolute top-1/2 z-20 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-secondary text-foreground shadow-lg transition-[opacity,transform,background-color] duration-300 outline-hidden hover:bg-primary focus-visible:ring-2 focus-visible:ring-ring active:scale-90";
const hiddenArrow = "pointer-events-none scale-75 opacity-0";

export function JumpBackCarousel({ sets }: { sets: StudySet[] }) {
  const totalDueCards = sets.reduce((sum, set) => sum + (set.dueCount || 0), 0);

  // Add due review card at the beginning if there are due cards
  const carouselItems =
    totalDueCards > 0 ? [{ id: "due-review-card", isDueReviewCard: true }, ...sets] : sets;

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { align: "start", containScroll: "trimSnaps", duration: 30 },
    [WheelGesturesPlugin({ forceWheelAxis: "x" })],
  );
  const [selected, setSelected] = useState(0);
  const [snapCount, setSnapCount] = useState(carouselItems.length);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(carouselItems.length > 1);

  useEffect(() => {
    if (!emblaApi) return;
    const sync = () => {
      setSelected(emblaApi.selectedScrollSnap());
      setSnapCount(emblaApi.scrollSnapList().length);
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    sync();
    emblaApi.on("select", sync).on("reInit", sync);
    return () => {
      emblaApi.off("select", sync).off("reInit", sync);
    };
  }, [emblaApi]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        emblaApi?.scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        emblaApi?.scrollNext();
      }
    },
    [emblaApi],
  );

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Recent study sets"
      data-ready={emblaApi ? "true" : undefined}
      onKeyDown={onKeyDown}
    >
      <div className="relative">
        <div
          ref={emblaRef}
          data-testid="carousel-viewport"
          className="cursor-grab overflow-hidden select-none active:cursor-grabbing"
        >
          <div data-testid="carousel-track" className="-ml-4 flex touch-pan-y">
            {carouselItems.map((item, index) => (
              <div
                key={"isDueReviewCard" in item ? item.id : (item as StudySet).id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${carouselItems.length}`}
                className="min-w-0 flex-[0_0_88%] pl-4 sm:flex-[0_0_656px]"
              >
                {"isDueReviewCard" in item ? (
                  <DueReviewCard totalDueCards={totalDueCards} />
                ) : (
                  <SetCard set={item as StudySet} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-linear-to-l from-background to-transparent transition-opacity duration-300 sm:w-28",
            canNext ? "opacity-100" : "opacity-0",
          )}
        />

        <button
          type="button"
          aria-label="Previous"
          tabIndex={canPrev ? 0 : -1}
          onClick={() => emblaApi?.scrollPrev()}
          className={cn(arrowClass, "-left-3 sm:-left-5", !canPrev && hiddenArrow)}
        >
          <ChevronLeft className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Next"
          tabIndex={canNext ? 0 : -1}
          onClick={() => emblaApi?.scrollNext()}
          className={cn(arrowClass, "right-0", !canNext && hiddenArrow)}
        >
          <ChevronRight className="size-6" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-center gap-0.5">
        {Array.from({ length: snapCount }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Go to slide ${index + 1}`}
            aria-current={index === selected ? "true" : undefined}
            onClick={() => emblaApi?.scrollTo(index)}
            className="group flex size-4 items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "size-2 rounded-full transition-[background-color,transform] duration-300",
                index === selected
                  ? "scale-100 bg-foreground"
                  : "scale-90 bg-muted-foreground/40 group-hover:bg-muted-foreground",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
