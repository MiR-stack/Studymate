import { clearToken, getToken } from "@/lib/auth";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3001";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl?: string | null;
  locale?: string | null;
  timeZone?: string | null;
  settings?: {
    dailyGoalCards: number;
    defaultStudyMode: string;
    shuffleByDefault: boolean;
    startWith: string;
  };
};

export type CardSide = { text: string; imageUrl?: string; audioUrl?: string };

export type ApiCard = {
  id: string;
  setId: string;
  position: number;
  term: CardSide;
  definition: CardSide;
  hint?: string;
  notes?: string;
  starred?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type ApiStudySet = {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  termLanguage?: string;
  definitionLanguage?: string;
  visibility: string;
  editableBy: string;
  tags: string[];
  coverImageUrl?: string;
  cardCount: number;
  createdAt: number;
  updatedAt: number;
  cards?: ApiCard[];
};

export type ApiFolder = {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  setCount?: number;
  createdAt: number;
  updatedAt: number;
  sets?: (ApiStudySet & { position: number; addedAt: number })[];
};

export type RecentSet = {
  id: string;
  title: string;
  cardCount: number;
  lastActivityAt: number;
};

export type UserStats = {
  cardsStudiedToday: number;
  dailyGoalCards: number;
  currentStreak: number;
  totalSets: number;
  totalCardsStudied: number;
};

export type SetProgress = {
  setId: string;
  total: number;
  dueCount: number;
  newCount: number;
  countsByLevel: Record<string, number>;
};

export type MatchLeaderboard = {
  setId: string;
  personalBest: { timeSeconds: number } | null;
  topTimes: { timeSeconds: number; userId: string }[];
};

export type CardProgressStatus = "new" | "learning" | "due";

export type CardProgressDetail = {
  cardId: string;
  setId?: string;
  status: CardProgressStatus;
  level: number;
  difficulty?: number;
  intervalDays?: number;
  lastReview?: number;
  dueAt?: number;
  reviewCount: number;
  lapseCount: number;
};

export type ProgressSummary = {
  totalCards: number;
  dueCards: number;
  masteredCards: number;
  learningCards: number;
  newCards: number;
  avgReviewCount: number;
  totalReviews: number;
  sets: {
    setId: string;
    cardCount: number;
    dueCount: number;
    masteredCount: number;
  }[];
};

export type DueCard = {
  cardId: string;
  setId: string;
  dueAt: number;
  level: number;
  reviewCount: number;
};

export type StarredCard = {
  cardId: string;
  setId: string;
  starredAt: number;
};

export type ReviewHistoryItem = {
  id: string;
  reviewedAt: number;
  correct: boolean;
  responseMs: number;
  levelAfter: number;
  intervalAfterDays: number;
  sessionId?: string;
};

export type AnswerResult = {
  cardId: string;
  correct: boolean;
  levelAfter: number;
  intervalAfterDays: number;
  dueAt: number;
};

export type SubmitAnswersResponse = {
  sessionId: string;
  setId: string;
  results: AnswerResult[];
};

export type UserSettings = {
  dailyGoalCards: number;
  defaultStudyMode: string;
  shuffleByDefault: boolean;
  startWith: string;
};

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | undefined>;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, query } = options;
  const url = new URL(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, value);
    }
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401) {
    clearToken();
  }

  if (!response.ok) {
    let message = response.statusText;
    let code: string | undefined;
    try {
      const payload = (await response.json()) as {
        error?: string;
        message?: string;
        code?: string;
      };
      message = payload.error || payload.message || message;
      code = payload.code;
    } catch {
      // The body was not JSON.
    }
    throw new ApiError(message, response.status, code);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  url: (path: string) => `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`,

  getMe: () => request<{ user: AuthUser }>("/api/auth/me").then((data) => data.user),

  logout: async () => {
    try {
      await request<{ message: string }>("/api/auth/logout", { method: "POST" });
    } catch {
      // The token is dropped locally even if the server already rejected it.
    }
    clearToken();
  },

  listSets: (query?: { search?: string; sort?: string; tag?: string }) =>
    request<{ sets: ApiStudySet[] }>("/api/sets", { query }).then((data) => data.sets),

  getSet: (id: string) => request<{ set: ApiStudySet }>(`/api/sets/${id}`).then((data) => data.set),

  createSet: (body: {
    title: string;
    description?: string;
    visibility?: string;
    editableBy?: string;
    cards?: { term: string; definition: string }[];
  }) =>
    request<{ set: ApiStudySet }>("/api/sets", { method: "POST", body }).then((data) => data.set),

  updateSet: (
    id: string,
    body: { title?: string; description?: string; visibility?: string; editableBy?: string },
  ) =>
    request<{ set: ApiStudySet }>(`/api/sets/${id}`, { method: "PATCH", body }).then(
      (data) => data.set,
    ),

  deleteSet: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/api/sets/${id}`, { method: "DELETE" }),

  importSet: (body: {
    title?: string;
    description?: string;
    format?: "csv" | "text";
    content: string;
  }) =>
    request<{ set: ApiStudySet }>("/api/sets/import", { method: "POST", body }).then(
      (data) => data.set,
    ),

  updateCard: (setId: string, cardId: string, body: { starred?: boolean }) =>
    request<{ card: ApiCard }>(`/api/sets/${setId}/cards/${cardId}`, {
      method: "PATCH",
      body,
    }).then((data) => data.card),

  listFolders: () => request<{ folders: ApiFolder[] }>("/api/folders").then((data) => data.folders),

  getFolder: (id: string) =>
    request<{ folder: ApiFolder }>(`/api/folders/${id}`).then((data) => data.folder),

  createFolder: (body: { name: string; description?: string }) =>
    request<{ folder: ApiFolder }>("/api/folders", { method: "POST", body }).then(
      (data) => data.folder,
    ),

  deleteFolder: (id: string) =>
    request<{ id: string; deleted: boolean }>(`/api/folders/${id}`, { method: "DELETE" }),

  addSetToFolder: (folderId: string, setId: string) =>
    request<{ folder: ApiFolder }>(`/api/folders/${folderId}/sets`, {
      method: "POST",
      body: { setId },
    }).then((data) => data.folder),

  removeSetFromFolder: (folderId: string, setId: string) =>
    request<{ folderId: string; setId: string; deleted: boolean }>(
      `/api/folders/${folderId}/sets/${setId}`,
      {
        method: "DELETE",
      },
    ),

  submitLearnAnswer: (
    setId: string,
    body: { cardId: string; correct: boolean; sessionId?: string; responseMs?: number },
  ) =>
    request<SubmitAnswersResponse>(`/api/study/${setId}/learn/answer`, {
      method: "POST",
      body,
    }),

  submitAnswers: (body: {
    setId: string;
    sessionId?: string;
    answers: { cardId: string; correct: boolean; responseMs?: number }[];
  }) => request<SubmitAnswersResponse>("/api/study/answers", { method: "POST", body }),

  submitTest: (
    setId: string,
    body: { answers: { cardId: string; given: string; promptSide?: "term" | "definition" }[] },
  ) => request<{ sessionId: string }>(`/api/study/${setId}/test/submit`, { method: "POST", body }),

  submitMatchScore: (setId: string, body: { timeSeconds: number; cardsMatched: number }) =>
    request<{ sessionId: string }>(`/api/study/${setId}/match/score`, { method: "POST", body }),

  getMatchLeaderboard: (setId: string) =>
    request<{ leaderboard: MatchLeaderboard }>(`/api/study/${setId}/match/leaderboard`).then(
      (data) => data.leaderboard,
    ),

  getRecents: () =>
    request<{ recents: RecentSet[] }>("/api/me/recents").then((data) => data.recents),

  getStats: () => request<{ stats: UserStats }>("/api/me/stats").then((data) => data.stats),

  // User Settings
  getSettings: () =>
    request<{ settings: UserSettings }>("/api/me/settings").then((data) => data.settings),

  updateSettings: (body: Partial<UserSettings>) =>
    request<{ settings: UserSettings }>("/api/me/settings", { method: "PATCH", body }).then(
      (data) => data.settings,
    ),

  // Progress endpoints
  getProgressSummary: () =>
    request<{ summary: ProgressSummary }>("/api/progress/summary").then((data) => data.summary),

  getDueCards: (setId?: string) =>
    request<{ dueCards: DueCard[] }>("/api/progress/due", { query: { setId } }).then(
      (data) => data.dueCards,
    ),

  getStarredCards: (setId?: string) =>
    request<{ starredCards: StarredCard[] }>("/api/progress/starred", { query: { setId } }).then(
      (data) => data.starredCards,
    ),

  getSetProgress: (setId: string) =>
    request<{ progress: CardProgressDetail[] }>(`/api/progress/sets/${setId}`).then(
      (data) => data.progress,
    ),

  resetSetProgress: (setId: string) =>
    request<{ setId: string; reset: boolean }>(`/api/progress/sets/${setId}`, {
      method: "DELETE",
    }),

  getCardProgress: (cardId: string) =>
    request<{ progress: CardProgressDetail }>(`/api/progress/cards/${cardId}`).then(
      (data) => data.progress,
    ),

  getCardReviewHistory: (cardId: string, limit?: number) =>
    request<{ history: ReviewHistoryItem[] }>(`/api/progress/cards/${cardId}/history`, {
      query: { limit: limit?.toString() },
    }).then((data) => data.history),

  resetCardProgress: (cardId: string) =>
    request<{ cardId: string; reset: boolean }>(`/api/progress/cards/${cardId}`, {
      method: "DELETE",
    }),

  toggleStarCard: (cardId: string) =>
    request<{ cardId: string; starred: boolean }>(`/api/progress/cards/${cardId}/star`, {
      method: "POST",
    }),
};
