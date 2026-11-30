import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { ctxOf } from "../intel/ops/source";
import { mayBrief } from "../intel/ops/oneone";
import { isIn, type Meeting } from "./model";

/**
 * Who may do what with meetings. Everyone who is signed in and not on
 * the read-only board may schedule and answer an invite (a meeting holds
 * no pay, so the IT manager may take part too). A meeting is read by the
 * organiser, the invitees, HR and the General Manager. Notes and minutes
 * are worked by the organiser and HR.
 */
export type Session = Pick<DemoState, "role" | "readOnly">;

export const meId = (d: DemoData, s: Session): string =>
  personFor(d, s.role);

export const maySchedule = (s: Session): boolean => !s.readOnly;

export const seesAll = (s: Session): boolean =>
  s.role === "hr" || s.role === "gm";

export const mayRead = (s: Session, me: string, m: Meeting): boolean =>
  seesAll(s) || isIn(m, me);

/** The organiser and HR work the notes, minutes and cancellation. */
export const mayWork = (s: Session, me: string, m: Meeting): boolean =>
  !s.readOnly && (m.organiserId === me || s.role === "hr");

/** May this viewer open the one-to-one brief of that person? The rule
 * is the brief's own (their line manager), so no link leads to a wall. */
export const mayOpenBrief = (d: DemoData, s: DemoState,
  personId: string): boolean => mayBrief(ctxOf(d, s, null), personId);
