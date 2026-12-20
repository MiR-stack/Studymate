import { queryOptions } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { loadStudyTarget } from "@/lib/study-sets";

export const queryKeys = {
  me: ["me"] as const,
  sets: (search?: string) => ["sets", search ?? ""] as const,
  set: (id: string) => ["sets", id] as const,
  folders: ["folders"] as const,
  folder: (id: string) => ["folders", id] as const,
  recents: ["me", "recents"] as const,
  stats: ["me", "stats"] as const,
  progress: (id: string) => ["sets", id, "progress"] as const,
  matchBoard: (id: string) => ["study", id, "match", "leaderboard"] as const,
  studyTarget: (id: string) => ["study-target", id] as const,
};

export const meQuery = queryOptions({
  queryKey: queryKeys.me,
  queryFn: api.getMe,
});

export const setsQuery = (search?: string) =>
  queryOptions({
    queryKey: queryKeys.sets(search),
    queryFn: () => api.listSets({ search }),
  });

export const setQuery = (id: string) =>
  queryOptions({
    queryKey: queryKeys.set(id),
    queryFn: () => api.getSet(id),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

export const foldersQuery = queryOptions({
  queryKey: queryKeys.folders,
  queryFn: api.listFolders,
});

export const folderQuery = (id: string) =>
  queryOptions({
    queryKey: queryKeys.folder(id),
    queryFn: () => api.getFolder(id),
  });

export const recentsQuery = queryOptions({
  queryKey: queryKeys.recents,
  queryFn: api.getRecents,
});

export const statsQuery = queryOptions({
  queryKey: queryKeys.stats,
  queryFn: api.getStats,
});

export const studyTargetQuery = (id: string) =>
  queryOptions({
    queryKey: queryKeys.studyTarget(id),
    queryFn: () => loadStudyTarget(id),
  });
