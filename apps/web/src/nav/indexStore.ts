import { useSyncExternalStore } from "react";
import type { SectionId } from "./types";

/**
 * Which section's index sheet is open ("All pages"), or none. A tiny
 * store so the rail, the top bar, the palette and the phone's More tab
 * can all open the one sheet the shell mounts.
 *
 * `more` is true when the phone's More tab opened it: the sheet then
 * starts on the person's own pages and offers "All pages" (with its
 * search) behind them (WALK FIX 15, nav/personal.ts).
 */
let open: SectionId | null = null;
let more = false;
const subs = new Set<() => void>();

const tell = (): void => subs.forEach((f) => f());

export function openIndex(section: SectionId | null): void {
  if (open === section && !more) return;
  open = section;
  more = false;
  tell();
}

/** The phone's More tab: the sheet opens on the person's own pages. */
export function openMore(section: SectionId): void {
  if (open === section && more) return;
  open = section;
  more = true;
  tell();
}

export const closeIndex = (): void => openIndex(null);

export function useIndexOpen(): SectionId | null {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, () => open, () => null);
}

/** True while the sheet is the phone's More sheet. */
export function useIndexMore(): boolean {
  return useSyncExternalStore((f) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, () => more, () => false);
}
