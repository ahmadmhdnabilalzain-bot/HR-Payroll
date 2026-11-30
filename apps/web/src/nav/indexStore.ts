import { useSyncExternalStore } from "react";
import type { IndexId } from "./types";

/**
 * Which section's index sheet is open ("All pages"), or none. A tiny
 * store so the rail, the top bar, the palette and the phone's More tab
 * can all open the one sheet the shell mounts.
 */
let open: IndexId | null = null;
const subs = new Set<() => void>();

export function openIndex(section: IndexId | null): void {
  if (open === section) return;
  open = section;
  subs.forEach((f) => f());
}

export const closeIndex = (): void => openIndex(null);

export function useIndexOpen(): IndexId | null {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, () => open, () => null);
}
