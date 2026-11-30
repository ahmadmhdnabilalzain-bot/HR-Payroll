import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";

/** Who reads what. HR acts and the General manager signs off; a person
 * reads their own terms and category under Me; the IT manager reads
 * none of it (it holds pay). */
export type Seat = "hr" | "gm" | "own" | "none";

export const seatOf = (role: Role): Seat => role === "hr" ? "hr"
  : role === "gm" ? "gm" : role === "it" ? "none" : "own";

export const mayEdit = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "hr" && !s.readOnly;

export const maySign = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "gm" && !s.readOnly;

/** The people a seat may open a person page for. */
export function mayOpenPerson(d: DemoData, s: DemoState, id: string)
  : boolean {
  if (d.people.person(id) === null) return false;
  const seat = seatOf(s.role);
  return seat === "hr" || seat === "gm" ||
    (seat === "own" && personFor(d, s.role) === id);
}

/** Everyone on the roster who has not left. */
export const activeIds = (d: DemoData): string[] => d.people.people()
  .filter((p) => p.leftOn === null).map((p) => p.id);
