import { useSyncExternalStore } from "react";
import type { Offer } from "./types";

/** What an action asks the shell to put on screen. */
export type HostRequest =
  | { kind: "confirm"; offer: Offer }
  | { kind: "explain-net"; personId: string }
  | { kind: "clock-in" }
  | { kind: "share-pro"; rowId: string };

export type Pending = (HostRequest & { n: number }) | null;

let current: Pending = null;
let counter = 0;
const listeners = new Set<() => void>();

const emit = (): void => listeners.forEach((l) => l());

/** Ask the action host for a panel; a new request replaces the old. */
export function requestHost(r: HostRequest): void {
  counter += 1;
  current = { ...r, n: counter };
  emit();
}

export function clearHost(): void {
  if (current === null) return;
  current = null;
  emit();
}

export function usePendingHost(): Pending {
  return useSyncExternalStore((cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, () => current, () => null);
}
