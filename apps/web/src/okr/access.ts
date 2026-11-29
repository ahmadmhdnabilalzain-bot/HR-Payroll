import type { OkrLevel } from "../demo/data/okr-types";

/**
 * Who sees and changes what, pure. Company and department objectives
 * are open to all staff (transparency by design); a personal objective
 * is the person's, their line manager chain's, HR's and the General
 * manager's. The IT role sees company objectives (and its own person's
 * objectives) only, and is not a line manager for OKRs. The chairman
 * (read only) sees company and department objectives and changes
 * nothing.
 */

export interface Viewer {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  /** The person the role stands for. */
  me: string;
  /** The chairman's read-only board. */
  readOnly: boolean;
  /** The people above a person in the line, nearest first. */
  chainOf(personId: string): readonly string[];
}

export interface Owned {
  level: OkrLevel;
  ownerId: string;
}

export function canSeeObjective(v: Viewer, o: Owned): boolean {
  if (o.level === "company") return true;
  if (o.level === "department") return v.role !== "it";
  if (o.ownerId === v.me) return true;
  if (v.readOnly) return false;
  if (v.role === "hr" || v.role === "gm") return true;
  return v.role === "manager" && v.chainOf(o.ownerId).includes(v.me);
}

/** May the viewer add a check-in to a key result? */
export function canCheckIn(v: Viewer, k: { ownerId: string },
  o: { level: OkrLevel; ownerId: string;
    contributors: readonly string[] }): boolean {
  if (v.readOnly) return false;
  if (k.ownerId === v.me || o.ownerId === v.me) return true;
  if (o.level !== "personal" && o.contributors.includes(v.me)) return true;
  if (v.role === "gm") return true;
  return v.role === "manager" && v.chainOf(k.ownerId).includes(v.me);
}

/** May the viewer set a company objective (add, edit, sign off)? */
export const canEditCompany = (v: Viewer): boolean =>
  !v.readOnly && v.role === "gm";

/** May the viewer add an objective to this cycle for this person? */
export function canPlanFor(v: Viewer, level: OkrLevel,
  ownerId: string): boolean {
  if (v.readOnly) return false;
  if (level === "company") return v.role === "gm";
  if (ownerId === v.me) return true;
  if (v.role === "gm" || v.role === "hr") return true;
  return v.role === "manager" && v.chainOf(ownerId).includes(v.me);
}

/** May the viewer nudge an owner (a manager, HR or the GM)? */
export const canNudge = (v: Viewer, ownerId: string): boolean =>
  !v.readOnly && ownerId !== v.me && (v.role === "gm" || v.role === "hr" ||
    (v.role === "manager" && v.chainOf(ownerId).includes(v.me)));

/** May the viewer run a quarterly review (save it, close the cycle)? */
export const canReview = (v: Viewer): boolean => !v.readOnly &&
  (v.role === "gm" || v.role === "hr" || v.role === "manager");
