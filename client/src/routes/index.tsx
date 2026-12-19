import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import {
  CreateArt,
  FlashcardsArt,
  LearnArt,
  MatchArt,
  TestArt,
} from "@/components/home/feed-art";
import { LogoMark } from "@/components/home/icons";
import { getToken } from "@/lib/auth";
import { cn } from "@/lib/utils";

const description =
  "Master whatever you're learning with flashcards, adaptive practice, tests and a matching game, all in one study home.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quizlet | Flashcards, practice tests and study games" },
      { name: "description", content: description },
      { property: "og:title", content: "Quizlet | Flashcards, practice tests and study games" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const pill =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-base font-semibold transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const primaryPill = cn(pill, "bg-primary text-primary-foreground hover:bg-primary-hover");
const quietPill = cn(pill, "bg-secondary text-foreground hover:bg-secondary-strong");

const tileArt = "h-44 md:h-44 md:min-h-0";

const modes: {
  name: string;
  blurb: string;
  to: "/home";
  art: ReactNode;
}[] = [
  { name: "Flashcards", blurb: "Flip through terms and definitions", to: "/home", art: <FlashcardsArt className={tileArt} /> },
  { name: "Learn", blurb: "Practice with adaptive questions", to: "/home", art: <LearnArt className={tileArt} /> },
  { name: "Test", blurb: "Check what you know before exam day", to: "/home", art: <TestArt className={tileArt} /> },
  { name: "Match", blurb: "Race against the clock to match terms", to: "/home", art: <MatchArt className={tileArt} /> },
];

const featureArt = "h-64 md:h-72 md:min-h-0";

function Feature({
  title,
  body,
  action,
  art,
  flip,
}: {
  title: string;
  body: string;
  action: ReactNode;
  art: ReactNode;
  flip?: boolean;
}) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className={cn(flip && "md:order-2")}>
        <h3 className="text-2xl leading-8 font-bold sm:text-3xl sm:leading-10">{title}</h3>
        <p className="mt-4 text-lg leading-7 text-muted-foreground">{body}</p>
        <div className="mt-8">{action}</div>
      </div>
      {art}
    </div>
  );
}

function Welcome() {
  // The session lives in the browser, so the header starts signed out and updates once it is read.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    setSignedIn(getToken() !== null);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            <LogoMark className="size-7" />
            <span className="text-xl font-bold tracking-tight">Quizlet</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-2 sm:gap-4">
            <a
              href="#study-modes"
              className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              Study tools
            </a>
            <Link
              to="/create-set"
              className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              Create
            </Link>
            {signedIn ? null : (
              <Link
                to="/auth"
                className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                Log in
              </Link>
            )}
            <Link
              to="/home"
              className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
            >
              {signedIn ? "Open my library" : "Sign up"}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_70%_at_50%_0%,color-mix(in_oklab,var(--primary)_38%,transparent),transparent)]"
          />
          <div className="relative mx-auto w-full max-w-[1200px] px-4 pt-16 pb-12 text-center sm:px-8 sm:pt-24">
            <h1 className="mx-auto max-w-3xl text-4xl leading-tight font-bold tracking-tight text-balance sm:text-6xl">
              How do you want to study?
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground text-pretty">
              {description}
            </p>
            <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link to="/home" className={primaryPill}>
                Start studying
              </Link>
              <Link to="/create-set" className={quietPill}>
                Create a flashcard set
              </Link>
            </div>
          </div>
        </section>

        <section id="study-modes" aria-labelledby="study-modes-title" className="mx-auto w-full max-w-[1200px] scroll-mt-20 px-4 pb-20 sm:px-8">
          <h2 id="study-modes-title" className="sr-only">
            Study modes
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modes.map((mode) => (
              <li key={mode.name} className="h-full">
                <Link
                  to={mode.to}
                  className="group block h-full rounded-[20px] border-2 border-border/60 bg-card p-3 transition-[border-color,transform] outline-hidden hover:-translate-y-1 hover:border-primary-soft focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {mode.art}
                  <div className="px-2 pt-4 pb-2">
                    <p className="flex items-center justify-between text-lg leading-7 font-bold">
                      {mode.name}
                      <ArrowRight className="size-5 text-primary-soft transition-transform group-hover:translate-x-1" />
                    </p>
                    <p className="mt-1 text-sm leading-5 text-muted-foreground">{mode.blurb}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="features-title" className="bg-card/50 py-20">
          <div className="mx-auto w-full max-w-[1200px] space-y-20 px-4 sm:px-8">
            <h2 id="features-title" className="mx-auto max-w-2xl text-center text-3xl leading-10 font-bold text-balance sm:text-4xl sm:leading-[1.2]">
              Every class, every test, one study home
            </h2>
            <Feature
              title="Turn your notes into flashcards"
              body="Type your terms or paste them in from a document or spreadsheet, and your set is ready to study in moments."
              art={<CreateArt className={featureArt} />}
              action={
                <Link to="/create-set" className={primaryPill}>
                  Create a set
                </Link>
              }
            />
            <Feature
              flip
              title="Practice until it sticks"
              body="Learn mode brings back the terms you miss until you get them right, so your time goes where you need it."
              art={<LearnArt className={featureArt} />}
              action={
                <Link to="/home" className={quietPill}>
                  Try Learn
                </Link>
              }
            />
            <Feature
              title="Walk into the exam ready"
              body="Build a practice test from any set, then see your score, your time and exactly which questions to revisit."
              art={<TestArt className={featureArt} />}
              action={
                <Link to="/home" className={quietPill}>
                  Take a practice test
                </Link>
              }
            />
            <Feature
              flip
              title="Keep it all in folders"
              body="Group your sets by class or exam and study a whole folder at once in any mode."
              art={<FlashcardsArt className={featureArt} />}
              action={
                <Link to="/flashcards" search={{ tab: "folders" }} className={quietPill}>
                  Browse folders
                </Link>
              }
            />
          </div>
        </section>

        <section aria-labelledby="closing-title" className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-8">
          <div className="rounded-[28px] bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
            <h2 id="closing-title" className="mx-auto max-w-xl text-3xl leading-10 font-bold text-balance">
              Ready to jump back in?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-lg leading-7 text-primary-foreground/85">
              Your sets, folders and study modes are waiting.
            </p>
            <Link
              to="/home"
              className={cn(pill, "mt-8 bg-primary-foreground text-primary hover:bg-primary-foreground/90")}
            >
              Start studying
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm font-semibold text-muted-foreground sm:px-8">
          <span className="flex items-center gap-2">
            <LogoMark className="size-5" />
            Quizlet
          </span>
          <nav aria-label="Footer" className="flex flex-wrap gap-6">
            <a href="https://quizlet.com/privacy" target="_blank" rel="noreferrer" className="rounded-sm outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              Privacy
            </a>
            <a href="https://quizlet.com/tos" target="_blank" rel="noreferrer" className="rounded-sm outline-hidden hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              Terms
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
