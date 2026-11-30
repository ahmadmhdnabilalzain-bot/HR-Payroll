import type { EngageSlice } from "./state";
import type { Hidden, Kudo } from "./types";

/**
 * Which posts a person sees. A hidden post (HR hid it, with a reason)
 * is gone from the wall, Home and profiles for everyone but HR, who see
 * it marked with the reason so they can restore it.
 */
export function visibleKudos(all: readonly Kudo[], s: EngageSlice,
  moderator: boolean): Kudo[] {
  return all.filter((k) => moderator || s.engage.hidden[k.id] === undefined);
}

export const hiddenOf = (s: EngageSlice, id: string): Hidden | undefined =>
  s.engage.hidden[id];

/** Posts to one person, newest first. */
export const receivedBy = (all: readonly Kudo[], id: string): Kudo[] =>
  all.filter((k) => k.to === id);
