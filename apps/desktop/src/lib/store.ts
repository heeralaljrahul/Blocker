import { useCallback, useSyncExternalStore } from "react";
import { PRESETS, blocklistFromPreset, blocklistSchema, type Blocklist } from "@app/core";
import { z } from "zod";

/**
 * Local blocklists (pre-account). Stored in the webview's localStorage; Phase 3 migrates them
 * to the user's account on first sign-in.
 */
const KEY = "focus.blocklists.v1";
const listSchema = z.array(blocklistSchema);

function defaults(): Blocklist[] {
  return ["social", "video", "chat"].map((id) => blocklistFromPreset(PRESETS.find((p) => p.id === id)!));
}

function read(): Blocklist[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = listSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data as Blocklist[];
    }
  } catch {
    /* storage unavailable or corrupt → defaults */
  }
  return defaults();
}

let current: Blocklist[] = read();
const listeners = new Set<() => void>();

function write(next: Blocklist[]) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* keep in memory */
  }
  listeners.forEach((l) => l());
}

export function useBlocklists() {
  const lists = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  const save = useCallback((list: Blocklist) => {
    write(current.some((l) => l.id === list.id) ? current.map((l) => (l.id === list.id ? list : l)) : [...current, list]);
  }, []);
  const remove = useCallback((id: string) => write(current.filter((l) => l.id !== id)), []);
  return { lists, save, remove };
}

export const newId = (prefix: string) =>
  `${prefix}_${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)}`;
