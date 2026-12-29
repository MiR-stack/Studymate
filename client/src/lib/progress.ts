import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  CardProgressDetail,
  DueCard,
  ProgressSummary,
  ReviewHistoryItem,
  StarredCard,
} from "./api";

// Query keys
export const progressKeys = {
  all: ["progress"] as const,
  summary: () => [...progressKeys.all, "summary"] as const,
  dueCards: (setId?: string) => [...progressKeys.all, "due", setId] as const,
  starredCards: (setId?: string) => [...progressKeys.all, "starred", setId] as const,
  setProgress: (setId: string) => [...progressKeys.all, "set", setId] as const,
  cardProgress: (cardId: string) => [...progressKeys.all, "card", cardId] as const,
  cardHistory: (cardId: string, limit?: number) =>
    [...progressKeys.all, "history", cardId, limit] as const,
};

// Hooks for fetching progress data

export function useProgressSummary() {
  return useQuery({
    queryKey: progressKeys.summary(),
    queryFn: () => api.getProgressSummary(),
  });
}

export function useDueCards(setId?: string) {
  return useQuery({
    queryKey: progressKeys.dueCards(setId),
    queryFn: () => api.getDueCards(setId),
  });
}

export function useStarredCards(setId?: string) {
  return useQuery({
    queryKey: progressKeys.starredCards(setId),
    queryFn: () => api.getStarredCards(setId),
  });
}

export function useSetProgress(setId: string) {
  return useQuery({
    queryKey: progressKeys.setProgress(setId),
    queryFn: () => api.getSetProgress(setId),
  });
}

export function useCardProgress(cardId: string) {
  return useQuery({
    queryKey: progressKeys.cardProgress(cardId),
    queryFn: () => api.getCardProgress(cardId),
  });
}

export function useCardReviewHistory(cardId: string, limit?: number) {
  return useQuery({
    queryKey: progressKeys.cardHistory(cardId, limit),
    queryFn: () => api.getCardReviewHistory(cardId, limit),
  });
}

// Mutations for modifying progress

export function useResetSetProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (setId: string) => api.resetSetProgress(setId),
    onSuccess: (data) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: progressKeys.setProgress(data.setId) });
      queryClient.invalidateQueries({ queryKey: progressKeys.summary() });
      queryClient.invalidateQueries({ queryKey: progressKeys.dueCards() });
    },
  });
}

export function useResetCardProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cardId: string) => api.resetCardProgress(cardId),
    onSuccess: (data) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: progressKeys.cardProgress(data.cardId) });
      queryClient.invalidateQueries({ queryKey: progressKeys.summary() });
      queryClient.invalidateQueries({ queryKey: progressKeys.dueCards() });
    },
  });
}

export function useToggleStarCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cardId: string) => api.toggleStarCard(cardId),
    onSuccess: (data) => {
      // Invalidate starred cards queries
      queryClient.invalidateQueries({ queryKey: progressKeys.starredCards() });
      queryClient.invalidateQueries({ queryKey: progressKeys.cardProgress(data.cardId) });
    },
  });
}

// Hooks for submitting answers (invalidates progress after submission)

export function useSubmitLearnAnswer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      setId,
      cardId,
      correct,
      sessionId,
      responseMs,
    }: {
      setId: string;
      cardId: string;
      correct: boolean;
      sessionId?: string;
      responseMs?: number;
    }) => api.submitLearnAnswer(setId, { cardId, correct, sessionId, responseMs }),
    onSuccess: (data) => {
      // Invalidate progress queries after answer is recorded
      queryClient.invalidateQueries({ queryKey: progressKeys.setProgress(data.setId) });
      queryClient.invalidateQueries({ queryKey: progressKeys.summary() });
      queryClient.invalidateQueries({ queryKey: progressKeys.dueCards(data.setId) });
      
      // Invalidate individual card progress for updated cards
      data.results?.forEach((result) => {
        queryClient.invalidateQueries({ queryKey: progressKeys.cardProgress(result.cardId) });
      });
    },
  });
}

export function useSubmitAnswers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      setId: string;
      sessionId?: string;
      answers: { cardId: string; correct: boolean; responseMs?: number }[];
    }) => api.submitAnswers(data),
    onSuccess: (data) => {
      // Invalidate progress queries after answers are recorded
      queryClient.invalidateQueries({ queryKey: progressKeys.setProgress(data.setId) });
      queryClient.invalidateQueries({ queryKey: progressKeys.summary() });
      queryClient.invalidateQueries({ queryKey: progressKeys.dueCards(data.setId) });
      
      // Invalidate individual card progress for updated cards
      data.results?.forEach((result) => {
        queryClient.invalidateQueries({ queryKey: progressKeys.cardProgress(result.cardId) });
      });
    },
  });
}

// Helper functions

export function getProgressStatusColor(status: CardProgressDetail["status"]): string {
  switch (status) {
    case "new":
      return "text-blue-600";
    case "learning":
      return "text-yellow-600";
    case "due":
      return "text-red-600";
    default:
      return "text-gray-600";
  }
}

export function getLevelLabel(level: number): string {
  switch (level) {
    case 0:
      return "New";
    case 1:
      return "Learning";
    case 2:
      return "Familiar";
    case 3:
      return "Proficient";
    case 4:
      return "Mastered";
    default:
      return "Unknown";
  }
}

export function getLevelColor(level: number): string {
  switch (level) {
    case 0:
      return "bg-gray-200 text-gray-700";
    case 1:
      return "bg-blue-200 text-blue-700";
    case 2:
      return "bg-yellow-200 text-yellow-700";
    case 3:
      return "bg-orange-200 text-orange-700";
    case 4:
      return "bg-green-200 text-green-700";
    default:
      return "bg-gray-200 text-gray-700";
  }
}

export function formatReviewTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

export function formatDueDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays < 7) return `Due in ${diffDays} days`;
  if (diffDays < 30) return `Due in ${Math.ceil(diffDays / 7)} weeks`;
  return `Due in ${Math.ceil(diffDays / 30)} months`;
}
