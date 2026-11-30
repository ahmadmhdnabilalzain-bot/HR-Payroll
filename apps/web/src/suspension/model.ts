import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { isLive, type SuspStatus, type Suspension } from "./state";

/**
 * Who sees and who acts (PEO-025). HR opens, lifts, moves a review date
 * and sets the policy. The General manager reads every case, signs off,
 * declines and takes back (never one about themselves). A person reads
 * their own status, read only, once HR has opened it and never a
 * declined one. A line manager reads their own status only. The IT role
 * reads nothing: no suspension, no pay.
 */
export const maySee = (s: Pick<DemoState, "role">): boolean =>
  s.role !== "it";

export const isOwn = (d: DemoData, s: Pick<DemoState, "role">,
  employeeId: string): boolean => personFor(d, s.role) === employeeId;

const writer = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  !s.readOnly && s.role !== "it";

/** HR opens, lifts and extends; never about themselves. */
export const mayRun = (d: DemoData, s: Pick<DemoState, "role" |
  "readOnly">, employeeId: string): boolean =>
  writer(s) && s.role === "hr" && personFor(d, s.role) !== employeeId;

/** The General manager signs off, declines and takes back. */
export const mayDecide = (d: DemoData, s: Pick<DemoState, "role" |
  "readOnly">, employeeId: string): boolean =>
  writer(s) && s.role === "gm" && personFor(d, s.role) !== employeeId;

export const maySettings = (s: Pick<DemoState, "role" | "readOnly">):
  boolean => writer(s) && s.role === "hr";

/** The cases this viewer may read, newest first. */
export function visibleCases(d: DemoData, s: DemoState): Suspension[] {
  if (s.role === "it") return [];
  if (s.role === "hr" || s.role === "gm") return s.suspCases;
  return s.suspCases.filter((c) => c.status !== "declined" &&
    isOwn(d, s, c.employeeId));
}

/** Suspended on a day: signed off, started, not ended. */
export const isSuspendedOn = (c: Suspension, today: string): boolean =>
  c.status === "signed" && c.start <= today;

/** The person's suspension in force or waiting, if any. */
export const liveCase = (cases: readonly Suspension[], employeeId: string):
  Suspension | undefined =>
  cases.find((c) => c.employeeId === employeeId && isLive(c));

export type Shown = "suspended" | "starts" | SuspStatus;

/** What the status reads as on a day. */
export const shownOn = (c: Suspension, today: string): Shown =>
  c.status !== "signed" ? c.status
    : c.start <= today ? "suspended" : "starts";

/** Signed off, started, and the review date has come. */
export const reviewDue = (c: Suspension, today: string): boolean =>
  c.status === "signed" && c.start <= today && c.review <= today;

/** What waits for HR (a review that has come) or the General manager
 * (a case that is open). */
export const waitsForGm = (c: Suspension): boolean => c.status === "open";

/** The status on a person's file: null where this viewer may not read
 * suspensions about them, else the live case's word or "none". */
export function profileStatus(d: DemoData, s: DemoState, employeeId: string,
  today: string): Shown | "none" | null {
  const mine = isOwn(d, s, employeeId);
  if (s.role === "it" || (!mine && s.role !== "hr" && s.role !== "gm")) {
    return null;
  }
  const c = visibleCases(d, s).find((x) => x.employeeId === employeeId &&
    isLive(x));
  return c === undefined ? "none" : shownOn(c, today);
}
