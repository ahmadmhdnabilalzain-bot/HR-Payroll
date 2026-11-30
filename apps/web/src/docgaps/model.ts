import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { teamOf } from "../docs/access";
import type { Gap } from "./rules";

/**
 * Who sees and who acts (DOC-022). HR defines the rules, reminds and
 * waives; the General manager reads everything and changes nothing.
 * A line manager reads counts for their team, by kind, never a name.
 * An employee reads their own list under Me. The IT role reads
 * nothing: these are personal documents.
 */
export type View = "all" | "team" | "own" | "none";

export const viewOf = (s: Pick<DemoState, "role">): View =>
  s.role === "hr" || s.role === "gm" ? "all"
    : s.role === "manager" ? "team" : s.role === "it" ? "none" : "own";

/** HR acts; nobody acts while reading as the chairman. */
export const mayAct = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "hr" && !s.readOnly;

/** The gaps this person's own list shows (their own, not waived). */
export const ownGaps = (d: DemoData, s: Pick<DemoState, "role">,
  gaps: readonly Gap[]): Gap[] => gaps.filter((g) =>
  g.employeeId === personFor(d, s.role));

/** The gaps of a line manager's team (counts only reach the screen). */
export function teamGaps(d: DemoData, s: Pick<DemoState, "role">,
  gaps: readonly Gap[]): Gap[] {
  const team = teamOf(d, personFor(d, s.role));
  return gaps.filter((g) => team.includes(g.employeeId));
}

/** People the viewer's own list or count may not reach: nobody for
 * HR and the General manager, the team for a manager. */
export const teamSize = (d: DemoData, s: Pick<DemoState, "role">):
  number => teamOf(d, personFor(d, s.role)).length;
