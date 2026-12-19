export type FeedSet = { title: string; cards: number; author: string };

export type FeedQuestion = { prompt: string; options: string[]; answer: number };

/** Sample sets from other people, suggested on the home page. */
export const nextSessionSets: FeedSet[] = [
  { title: "Mock Vocabulary D-01", cards: 30, author: "yeahdoward0" },
  { title: "Unit 7- Employment - el mundo del trabajo", cards: 40, author: "MZTMA" },
  { title: "Word Smart 1-2", cards: 1430, author: "MSHRIDOY" },
  { title: "IBA Previous Day-02", cards: 62, author: "tahsin_rahman" },
  { title: "Barrons 333 - High Frequency Words - Pictured", cards: 333, author: "gre_daily" },
];

export const staffPickSets: FeedSet[] = [
  { title: "Quizlet basics", cards: 11, author: "Quizlet" },
  { title: "Common Quizlet questions", cards: 9, author: "Quizlet" },
  { title: "Effective study strategies", cards: 8, author: "Quizlet" },
  { title: "Hello in different languages", cards: 20, author: "Quizlet" },
  { title: "World flags", cards: 48, author: "Quizlet" },
];

export const wordSmartQuestions: FeedQuestion[] = [
  {
    prompt: "remuneration",
    options: [
      "To step down from a position of power or responsibility",
      "To run away; to flee",
      "Payment; recompense",
      "To make ashamed; to embarrass",
    ],
    answer: 2,
  },
  {
    prompt: "abdicate",
    options: [
      "To step down from a position of power or responsibility",
      "To praise warmly",
      "To make worse",
      "To speak at length",
    ],
    answer: 0,
  },
  {
    prompt: "abash",
    options: ["To shorten", "To make ashamed; to embarrass", "To give up", "To run away; to flee"],
    answer: 1,
  },
  {
    prompt: "abscond",
    options: ["To absorb fully", "To forgive", "To hold back", "To leave secretly; to flee"],
    answer: 3,
  },
];

export const barronsQuestions: FeedQuestion[] = [
  {
    prompt: "impede",
    options: ["Suspended action", "Valueless material", "Attention to detail", "Hinder; block"],
    answer: 3,
  },
  {
    prompt: "abeyance",
    options: ["Suspended action", "Open hostility", "A sharp reply", "Great wealth"],
    answer: 0,
  },
  {
    prompt: "laud",
    options: ["To delay", "To praise", "To mock", "To hide"],
    answer: 1,
  },
  {
    prompt: "mitigate",
    options: ["To copy closely", "To stir up", "To make less severe", "To refuse firmly"],
    answer: 2,
  },
];

export const triviaQuestions: FeedQuestion[] = [
  { prompt: "How many hearts does an octopus have?", options: ["7", "1", "3", "5"], answer: 2 },
  {
    prompt: "Which planet has the shortest day?",
    options: ["Jupiter", "Mars", "Earth", "Mercury"],
    answer: 0,
  },
  {
    prompt: "What is the largest ocean on Earth?",
    options: ["Atlantic", "Pacific", "Indian", "Arctic"],
    answer: 1,
  },
  {
    prompt: "How many bones are in the adult human body?",
    options: ["186", "198", "212", "206"],
    answer: 3,
  },
];
