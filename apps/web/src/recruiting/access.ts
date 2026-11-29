import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { intViews, type CandView } from "./log";
import { reqViews } from "./reqs";

/**
 * Who sees what of a candidate (spec section 6). HR sees everything and
 * edits. The General manager sees everything. A hiring manager sees the
 * candidates on their own requisitions, an interviewer the candidates on
 * the interviews assigned to them: the name, the CV file name, the stage
 * and the scorecards, but never nationality, pay expectation or contact
 * details. IT and the employee see no candidate. Nationality is held for
 * the employer's Emiratisation reporting only (DL 33/2021 Art 4).
 */

export interface Rights {
  /** May open the candidate at all. */
  open: boolean;
  /** HR changes the pipeline, books, decides, prepares offers. */
  edit: boolean;
  nationality: boolean;
  expectation: boolean;
  contact: boolean;
  /** Offer pay and the offer's own page. */
  offers: boolean;
  why: string;
}

const NONE: Rights = { open: false, edit: false, nationality: false,
  expectation: false, contact: false, offers: false, why: "" };

export function rightsFor(d: DemoData, s: DemoState, c: CandView): Rights {
  if (s.role === "hr") {
    return { open: true, edit: true, nationality: true,
      expectation: true, contact: true, offers: true, why: "HR" };
  }
  if (s.role === "gm") {
    return { open: true, edit: false, nationality: true,
      expectation: true, contact: true, offers: true, why: "General manager" };
  }
  if (s.role !== "manager") return NONE;
  const me = personFor(d, s.role);
  const req = reqViews(d, s).find((r) => r.key === c.requisitionId);
  const hm = req !== undefined && (req.hiringManagerId === me ||
    req.request.raisedById === me);
  const panel = intViews(d, s).some((iv) => iv.candidateId === c.id &&
    iv.panelIds.includes(me));
  if (!hm && !panel) return NONE;
  return { open: true, edit: false, nationality: false,
    expectation: false, contact: false, offers: false,
    why: hm ? "Hiring manager" : "Interviewer" };
}

/** May this role see recruiting pages at all (the hub)? */
export const mayRecruit = (role: DemoState["role"]): boolean =>
  role === "hr" || role === "gm" || role === "manager";

export const mayRefer = (role: DemoState["role"]): boolean =>
  role !== "it";

/** The candidates the viewer may open. */
export const visibleCandidates = (d: DemoData, s: DemoState,
  all: readonly CandView[]): CandView[] =>
  all.filter((c) => rightsFor(d, s, c).open);
