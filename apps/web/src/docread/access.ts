import type { GrantId } from "../nav/seats";
import type { Target } from "./types";

/**
 * Who may attach a document to which target, who may sign a draft off,
 * and who may open a reading. Pure, so tests read it without a screen.
 * The chairman's read-only board attaches and signs nothing. Employee
 * identity documents are opened by the person who attached them and by
 * HR only: never the finance seat, never IT.
 */
export type Who = "hr" | "gm" | "manager" | "employee" | "it";

export interface Seat { role: Who; grants: readonly GrantId[];
  readOnly: boolean }

const has = (s: Seat, ...g: GrantId[]): boolean =>
  g.some((x) => s.grants.includes(x));

export function canAttach(s: Seat, t: Target): boolean {
  if (s.readOnly) return false;
  switch (t) {
    case "expense": return s.role === "manager" || s.role === "employee";
    case "payable": return s.role === "hr" || s.role === "gm" ||
      has(s, "finance_officer", "accountant");
    case "pro-quote": return s.role === "hr" || s.role === "gm" ||
      has(s, "pro_coordinator");
    case "fine": return s.role === "hr" || s.role === "gm" ||
      has(s, "fleet_manager", "finance_officer", "accountant");
    case "it-cost": return s.role === "it" || s.role === "hr" ||
      s.role === "gm";
    case "employee-doc": return s.role === "hr" || s.role === "employee" ||
      s.role === "manager";
  }
}

/** The targets a seat may drop a document on. */
export const targetsFor = (s: Seat): Target[] =>
  (["expense", "payable", "pro-quote", "fine", "it-cost", "employee-doc"] as
    Target[]).filter((t) => canAttach(s, t));

/** Who may sign a draft off or decline it (a different person from the
 * one who attached it; the reducer enforces that part). */
export function canSignOff(s: Seat, t: Target): boolean {
  if (s.readOnly) return false;
  switch (t) {
    case "payable": return s.role === "hr" || s.role === "gm" ||
      has(s, "finance_officer", "accountant");
    case "it-cost": return s.role === "hr" || s.role === "gm" ||
      has(s, "finance_officer");
    case "fine": return s.role === "hr" || s.role === "gm" ||
      has(s, "fleet_manager");
    case "employee-doc": return s.role === "hr" || s.role === "gm";
    case "expense":
    case "pro-quote": return false;
  }
}

/** May this seat open a reading made by `by` for `target`? */
export function canOpen(s: Seat, target: Target, by: string, me: string)
  : boolean {
  if (by === me) return true;
  if (target === "employee-doc") return s.role === "hr" || s.role === "gm";
  if (target === "expense") return s.role === "hr" || s.role === "gm" ||
    has(s, "finance_officer", "accountant");
  return canSignOff(s, target) || canAttach(s, target);
}

/** The IT role sees and edits no amounts, whatever the switch says. */
export const seesAmounts = (s: { role: string; hideAmounts: boolean;
  supportId?: string | null }): boolean => s.role !== "it" &&
  !s.hideAmounts && (s.supportId === undefined || s.supportId === null);
