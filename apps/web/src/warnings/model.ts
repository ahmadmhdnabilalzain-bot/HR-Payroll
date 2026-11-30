import { daysBetween } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { CaseStatus, WarnCase } from "./state";

/** The catalogue word for a case's status. */
export const STATUS_KEY = { booked: "warnings.stBooked",
  issued: "warnings.stIssued", revoked: "warnings.stRevoked",
  declined: "warnings.stDeclined" } as const satisfies
  Record<CaseStatus, string>;

/**
 * Who sees and who acts on a warning (24ce). HR books, signs off,
 * declines, takes back and answers a grievance. The General manager
 * reads every case and acts only on one about HR itself (nobody decides
 * their own). A person reads their own cases once HR has booked them
 * (the written notice) and never a declined one: a decline means no
 * notice was given. A line manager reads nothing about their team. The
 * IT role reads nothing at all.
 */
export const ownCase = (d: DemoData, s: Pick<DemoState, "role">,
  c: Pick<WarnCase, "employeeId">): boolean =>
  personFor(d, s.role) === c.employeeId;

/** The cases this viewer may read, newest first. */
export function visibleCases(d: DemoData, s: DemoState): WarnCase[] {
  if (s.role === "it") return [];
  if (s.role === "hr" || s.role === "gm") return s.warnCases;
  return s.warnCases.filter((c) => c.status !== "declined" &&
    ownCase(d, s, c));
}

/** May this viewer decide on a case about `employeeId`? */
export function mayAct(d: DemoData, s: Pick<DemoState, "role" |
  "readOnly">, employeeId: string): boolean {
  if (s.readOnly) return false;
  if (personFor(d, s.role) === employeeId) return false;
  if (s.role === "hr") return true;
  return s.role === "gm" && employeeId === d.people.personas().hrId;
}

/** May this viewer see the area at all? */
export const maySee = (s: Pick<DemoState, "role">): boolean =>
  s.role !== "it";

/** Days left on the 60-day clock once the statement is recorded
 * (negative once past); null before the statement. Shown, never held. */
export function imposeLeft(c: WarnCase, imposeDays: number, today: string):
  number | null {
  return c.statement === null ? null
    : imposeDays - daysBetween(c.statement.on, today);
}

/** The cases that wait for HR: booked and not yet signed off, and
 * issued ones with a grievance not yet answered. */
export const waitsForHr = (c: WarnCase): boolean =>
  c.status === "booked" || (c.status === "issued" &&
    c.grievance !== null && c.outcome === null);

/** The person's own cases that wait for them: a booked one with no
 * statement yet. */
export const waitsForPerson = (c: WarnCase): boolean =>
  c.status === "booked" && c.statement === null;

/** The number on the person's file (not declined, not taken back), or
 * null where this viewer may not read warnings about them. */
export function profileCount(d: DemoData, s: DemoState,
  employeeId: string): number | null {
  const mine = personFor(d, s.role) === employeeId;
  if (s.role === "it" || (!mine && s.role !== "hr" && s.role !== "gm")) {
    return null;
  }
  return visibleCases(d, s).filter((c) => c.employeeId === employeeId &&
    c.sick === undefined && (c.status === "booked" ||
      c.status === "issued")).length;
}
