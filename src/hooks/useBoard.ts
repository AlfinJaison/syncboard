"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BoardStore } from "@/lib/board-store";
import type { SeedTask } from "@/lib/board";

/** One BoardStore per mounted board; providers connect on mount and disconnect on unmount. */
export function useBoard(boardId: string, seed: SeedTask[]) {
  const [store] = useState(() => new BoardStore(boardId, seed));

  useEffect(() => {
    store.connect();
    return () => store.disconnect();
  }, [store]);

  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { store, ...snapshot };
}
