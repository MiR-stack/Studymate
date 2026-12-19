import { useCallback, useSyncExternalStore } from "react";

// Stars live for the visit, so a card starred in Flashcards is still starred in Match.
const starredBySet = new Map<string, string[]>();
const listeners = new Set<() => void>();
const none: string[] = [];

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The starred card ids of a set, and a way to replace them. */
export function useStarred(setId: string): [string[], (next: string[]) => void] {
  const starred = useSyncExternalStore(
    subscribe,
    () => starredBySet.get(setId) ?? none,
    () => none,
  );
  const setStarred = useCallback(
    (next: string[]) => {
      starredBySet.set(setId, next);
      for (const listener of listeners) listener();
    },
    [setId],
  );
  return [starred, setStarred];
}
