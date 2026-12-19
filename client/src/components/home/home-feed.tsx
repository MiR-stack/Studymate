import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { CircleDashed, Grid3x3, Headphones, Layers, Rocket, SquareStack } from "lucide-react";
import { toast } from "sonner";

import { MatchIcon } from "@/components/match/match-icon";
import {
  barronsQuestions,
  nextSessionSets,
  staffPickSets,
  triviaQuestions,
  wordSmartQuestions,
} from "@/lib/home-feed";
import {
  BlastArt,
  BlocksArt,
  CreateArt,
  FlashcardsArt,
  LearnArt,
  MatchArt,
  PodcastArt,
} from "./feed-art";
import { FeatureCard, FeedSection, HideMenu, SetsCarousel, primaryAction, quietAction } from "./feed-cards";
import { LogoMark } from "./icons";
import { LearnQuestions } from "./learn-questions";

type Item = {
  id: string;
  label: string;
  /** Shown as the section heading under the label; also names the item when it is hidden. */
  title?: string;
  /** Where the hide menu sits: in the section heading, or inside the card. */
  render: (menu: ReactNode) => ReactNode;
  menuInHeading?: boolean;
};

const modeIcon = "size-8 fill-primary/60 text-info";
const soon = (name: string) => () => toast(`${name} isn't available yet`);

const blast = (id: string, title: string): Item => ({
  id,
  label: "Switch it up with a game",
  render: (menu) => (
    <FeatureCard
      icon={<Rocket className={modeIcon} />}
      title={title}
      description="Blast correct answers before time's up"
      menu={menu}
      art={<BlastArt />}
      action={
        <button type="button" onClick={soon("Blast")} className={quietAction}>
          Play Blast
        </button>
      }
    />
  ),
});

const blocks = (id: string, title: string): Item => ({
  id,
  label: "Switch it up with a game",
  render: (menu) => (
    <FeatureCard
      icon={<Grid3x3 className={modeIcon} />}
      title={title}
      description="Get more moves by answering correctly"
      menu={menu}
      art={<BlocksArt />}
      action={
        <button type="button" onClick={soon("Blocks")} className={quietAction}>
          Play Blocks
        </button>
      }
    />
  ),
});

const items: Item[] = [
  {
    id: "personalise",
    label: "Personalise your content",
    render: (menu) => (
      <FeatureCard
        icon={<LogoMark className="size-9" />}
        title="Find the latest content based on your exams"
        menu={menu}
        action={
          <button type="button" onClick={soon("Courses and exams")} className={quietAction}>
            Update courses and exams
          </button>
        }
      />
    ),
  },
  {
    id: "podcast",
    label: "New: Podcast mode",
    render: (menu) => (
      <FeatureCard
        icon={<Headphones className="size-9 text-primary-soft" />}
        title="Make a podcast from your notes"
        menu={menu}
        art={<PodcastArt />}
        action={
          <button type="button" onClick={soon("Podcast mode")} className={primaryAction}>
            Generate a podcast
          </button>
        }
      />
    ),
  },
  {
    id: "next-session",
    label: "For your next study session",
    menuInHeading: true,
    render: () => <SetsCarousel sets={nextSessionSets} label="For your next study session" />,
  },
  {
    id: "game-match",
    label: "Switch it up with a game",
    render: (menu) => (
      <FeatureCard
        icon={<MatchIcon className="size-10" />}
        title="Assurance_Chapter_2"
        description="Race against the clock to match terms"
        menu={menu}
        art={<MatchArt />}
        action={
          <Link to="/match/$setId" params={{ setId: "assurance-chapter-2" }} className={quietAction}>
            Play Match
          </Link>
        }
      />
    ),
  },
  blast("game-blast", "Unit 7- Employment - el mundo del trabajo"),
  {
    id: "learn-word-smart",
    label: "Learn questions",
    title: "Word Smart 1-2",
    menuInHeading: true,
    render: () => <LearnQuestions questions={wordSmartQuestions} />,
  },
  {
    id: "up-next-flashcards",
    label: "Up next: Flashcards",
    render: (menu) => (
      <FeatureCard
        icon={<SquareStack className="size-8 fill-primary text-info" />}
        title="Assurance_Chapter_2"
        description="Flip through terms and definitions"
        menu={menu}
        art={<FlashcardsArt />}
        action={
          <Link to="/study/$setId" params={{ setId: "assurance-chapter-2" }} className={quietAction}>
            Review with flashcards
          </Link>
        }
      />
    ),
  },
  blocks("game-blocks", "IBA Previous Day-02"),
  {
    id: "learn-barrons",
    label: "Learn questions",
    title: "Barrons 333 - High Frequency Words - Pictured",
    menuInHeading: true,
    render: () => <LearnQuestions questions={barronsQuestions} />,
  },
  {
    id: "create",
    label: "Study exactly what you need",
    render: (menu) => (
      <FeatureCard
        icon={<Layers className={modeIcon} />}
        title="Create your own flashcards"
        description="Study exactly what's on your test"
        menu={menu}
        art={<CreateArt />}
        action={
          <Link to="/create-set" className={primaryAction}>
            Create flashcards
          </Link>
        }
      />
    ),
  },
  {
    id: "up-next-learn",
    label: "Up next: Learn",
    render: (menu) => (
      <FeatureCard
        icon={<CircleDashed className="size-8 text-primary" strokeWidth={3} />}
        title="BTF_chapter_07"
        description="Practice with adaptive questions"
        menu={menu}
        art={<LearnArt />}
        action={
          <Link to="/learn/$setId" params={{ setId: "btf-chapter-07" }} className={quietAction}>
            Practice with Learn
          </Link>
        }
      />
    ),
  },
  {
    id: "learn-trivia",
    label: "Learn questions",
    title: "General trivia",
    menuInHeading: true,
    render: () => <LearnQuestions questions={triviaQuestions} />,
  },
  {
    id: "staff-picks",
    label: "Staff picks",
    title: "Try out these flashcard sets",
    menuInHeading: true,
    render: () => <SetsCarousel sets={staffPickSets} label="Staff picks" />,
  },
  blast("game-blast-hello", "Hello in different languages"),
  blocks("game-blocks-flags", "World flags"),
];

/** The suggestions below "Study with friends". Each one can be hidden until the page is reloaded. */
export function HomeFeed() {
  const [hidden, setHidden] = useState<string[]>([]);

  return (
    <>
      {items
        .filter((item) => !hidden.includes(item.id))
        .map((item) => {
          const name = item.title ?? item.label;
          const menu = (
            <HideMenu
              name={name}
              onHide={() => {
                setHidden((ids) => [...ids, item.id]);
                toast(`"${name}" is hidden`, {
                  action: {
                    label: "Undo",
                    onClick: () => setHidden((ids) => ids.filter((id) => id !== item.id)),
                  },
                });
              }}
            />
          );
          return (
            <FeedSection
              key={item.id}
              id={item.id}
              label={item.label}
              {...(item.title ? { title: item.title } : {})}
              menu={item.menuInHeading ? menu : undefined}
            >
              {item.render(menu)}
            </FeedSection>
          );
        })}
    </>
  );
}
