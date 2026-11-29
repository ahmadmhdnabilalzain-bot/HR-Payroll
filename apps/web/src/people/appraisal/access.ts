import type { ApprStageId } from "../../demo/data/appraisal-rules";
import type { DemoData } from "../../demo/data/types";
import type { Role } from "../../demo/state";
import { personFor } from "../../demo/time-off";

/**
 * Who may read an appraisal, in one place. The screen, the PDF, the
 * CSV, the bell and the profile chart all ask here, so none of them can
 * show more than another.
 *
 * Ratings and comments are visible to the person, their line manager
 * chain (the manager and everyone above, up to the General manager),
 * HR and the General manager. Never to a peer. The IT manager sees
 * none of it, not even their own: that review is read when they sign
 * in as the person (a ruling, DEMO.md "Appraisals").
 * The person sees the manager's rating and comment only once results
 * are shared; the manager's private notes never reach the person.
 */

export interface Viewer { role: Role; personId: string }

export type Relation = "self" | "chain" | "hr" | "gm" | "none";

export function viewerOf(d: DemoData, role: Role): Viewer {
  return { role, personId: personFor(d, role) };
}

/** The people above a person, nearest first, up to the General manager. */
export const chainOf = (d: DemoData, employeeId: string): string[] =>
  d.team.reportingLine(employeeId).map((p) => p.employeeId);

/** How the viewer stands to the person the review is about. */
export function relationOf(d: DemoData, v: Viewer, employeeId: string)
  : Relation {
  if (v.role === "it") return "none";
  if (v.personId === employeeId) return "self";
  if (v.role === "hr") return "hr";
  if (v.role === "gm") return "gm";
  return chainOf(d, employeeId).includes(v.personId) ? "chain" : "none";
}

export interface Visibility {
  relation: Relation;
  /** May open the record at all. */
  open: boolean;
  /** The person's own self review. */
  self: boolean;
  /** The manager's rating and comment. */
  manager: boolean;
  /** The manager's private notes. */
  notes: boolean;
  /** The suggested rating and its basis. */
  suggestion: boolean;
  /** The rating after calibration. */
  final: boolean;
  /** Calibration moves and their reasons. */
  moves: boolean;
  /** Internal notes and the record's history of reviewers. */
  internal: boolean;
  /** The official summary as a PDF. */
  pdf: boolean;
}

const NONE: Visibility = { relation: "none", open: false, self: false,
  manager: false, notes: false, suggestion: false, final: false,
  moves: false, internal: false, pdf: false };

const AFTER_LOCK: readonly (ApprStageId | "draft")[] = ["signoff",
  "shared"];

/** What a viewer may see of one review, given where its cycle stands. */
export function visibilityOf(rel: Relation,
  stage: ApprStageId | "draft"): Visibility {
  const shared = stage === "shared";
  const locked = AFTER_LOCK.includes(stage);
  switch (rel) {
    case "none": return NONE;
    case "self": return { relation: rel, open: true, self: true,
      manager: shared, notes: false, suggestion: false, final: shared,
      moves: false, internal: false, pdf: shared };
    case "chain": return { relation: rel, open: true, self: true,
      manager: true, notes: true, suggestion: true, final: locked,
      moves: false, internal: true, pdf: false };
    case "hr":
    case "gm": return { relation: rel, open: true, self: true,
      manager: true, notes: true, suggestion: true, final: true,
      moves: true, internal: true, pdf: true };
  }
}

export function visibilityFor(d: DemoData, v: Viewer, employeeId: string,
  stage: ApprStageId | "draft"): Visibility {
  return visibilityOf(relationOf(d, v, employeeId), stage);
}

/** Cycle pages, calibration, outcomes and reports: HR and the GM. */
export const mayRunCycles = (role: Role): boolean =>
  role === "hr" || role === "gm";
