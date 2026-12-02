import {
  apprFlags,
  apprLate,
  apprMay,
  apprProposals,
  apprSpread,
  type ApprFlag,
  type ApprLate,
  type ApprProposal,
} from "../../demo/data/appraisal-rules";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import {
  currentCycle,
  cycleViews,
  reviewViews,
  today,
  type CycleView,
  type ReviewView,
} from "./model";

/**
 * What the cycle pages count: progress, who is late, the calibration
 * flags, the spread of ratings, the proposals, and the one counter
 * appraisals have ("Reviews to do"), which is never part of the
 * approvals inbox or Home's "Waiting for a decision".
 */

export interface Progress {
  eligible: number;
  selfStarted: number;
  selfSent: number;
  managerSent: number;
  rated: number;
  moved: number;
}

export function progressOf(rows: readonly ReviewView[]): Progress {
  return { eligible: rows.length,
    selfStarted: rows.filter((r) => r.selfStarted).length,
    selfSent: rows.filter((r) => r.selfSent).length,
    managerSent: rows.filter((r) => r.managerSent).length,
    rated: rows.filter((r) => r.finalRating !== null).length,
    moved: rows.filter((r) => r.move !== null).length };
}

/** The rating that stands, for the reviews that have one. */
const ratedRows = (rows: readonly ReviewView[]) =>
  rows.filter((r): r is ReviewView & { finalRating: number } =>
    r.finalRating !== null);

export function flagsOf(rows: readonly ReviewView[]): ApprFlag[] {
  return apprFlags(ratedRows(rows).filter((r) => !r.final).map((r) => ({
    reviewId: r.id, managerId: r.managerId, rating: r.finalRating,
    suggested: r.suggestion.rating,
    comment: r.move !== null ? r.move.reason : r.managerForm.comment })));
}

export function lateOf(d: DemoData, c: CycleView,
  rows: readonly ReviewView[], day: string): ApprLate[] {
  if (c.stage === "draft") return [];
  const { hrId, gmId } = d.people.personas();
  return apprLate(c.spec.dates, c.stage, rows.map((r) => ({
    reviewId: r.id, employeeId: r.employeeId, managerId: r.managerId,
    selfSubmitted: r.selfSent, managerSubmitted: r.managerSent ||
      r.managerId === null })), day, hrId, gmId);
}

export interface SpreadGroup { key: string; label: string;
  count: number; rows: ReturnType<typeof apprSpread> }

/** The spread of standing ratings, all together or by a grouping. */
export function spreadBy(rows: readonly ReviewView[],
  by: "all" | "department" | "grade"): SpreadGroup[] {
  const rated = ratedRows(rows);
  const keyOf = (r: ReviewView): [string, string] => by === "department"
    ? [r.departmentId, r.departmentText] : by === "grade"
      ? [`g${Math.ceil(r.grade / 2)}`, `Grades ${Math.ceil(r.grade / 2) *
        2 - 1} to ${Math.ceil(r.grade / 2) * 2}`] : ["all", "Everyone"];
  const keys = [...new Map(rated.map((r) => [keyOf(r)[0], keyOf(r)[1]]))];
  return keys.sort((a, b) => a[1] < b[1] ? -1 : 1).map(([key, label]) => {
    const mine = rated.filter((r) => keyOf(r)[0] === key);
    return { key, label, count: mine.length,
      rows: apprSpread(mine.map((r) => r.finalRating)) };
  });
}

export interface DeptCompletion { id: string; name: string;
  eligible: number; selfSent: number; managerSent: number }

export function completionBy(rows: readonly ReviewView[])
  : DeptCompletion[] {
  const ids = [...new Set(rows.map((r) => r.departmentId))];
  return ids.map((id) => {
    const mine = rows.filter((r) => r.departmentId === id);
    return { id, name: mine[0]?.departmentText ?? id,
      eligible: mine.length,
      selfSent: mine.filter((r) => r.selfSent).length,
      managerSent: mine.filter((r) => r.managerSent).length };
  }).sort((a, b) => a.name < b.name ? -1 : 1);
}

export interface Candidate { key: string; review: ReviewView;
  proposal: ApprProposal }

/** Proposals for the standing ratings of a cycle. Proposals only. */
export function candidates(d: DemoData, c: CycleView,
  rows: readonly ReviewView[]): Candidate[] {
  return ratedRows(rows).flatMap((r) => {
    const p = d.people.person(r.employeeId);
    const history = d.appraisal.history(r.employeeId)
      .filter((h) => h.cycleId !== c.spec.id)
      .map((h) => h.final?.rating ?? 0).reverse();
    return apprProposals({ rating: r.finalRating, history,
      grade: r.grade, joinedOn: p?.joinedOn ?? "2000-01-01",
      onProbation: p?.probationEndsOn != null && p.probationEndsOn >
        today(d), day: today(d) }).map((proposal) => ({
      key: `${r.id}:${proposal.kind}`, review: r, proposal }));
  });
}

export type ToDoPart = "own" | "team" | "cycle" | "all";

/**
 * A team review the manager can rate now: the employee's self review is
 * in, the manager's is not, and the open cycle still lets the manager
 * edit. The one rule behind "to rate now" on Home, on the reviews page
 * and in the Me count. A self review not yet sent is not the manager's
 * work (see `waitingOnEmployee`).
 */
export function teamRateNow(r: ReviewView): boolean {
  return r.cycle.stage !== "draft" && !r.cycle.closed && r.selfSent &&
    !r.managerSent && apprMay("manager-edit", { stage: r.cycle.stage,
      locked: r.cycle.locked, selfSubmitted: r.selfSent,
      managerSubmitted: r.managerSent }).ok;
}

/** A team review the employee has not started yet: the manager waits. */
export const waitingOnEmployee = (r: ReviewView): boolean =>
  r.cycle.stage !== "draft" && !r.cycle.closed && !r.selfSent &&
  !r.managerSent;

/**
 * "Reviews to do" for the person the role stands for: their own self
 * review, the team reviews waiting for them, calibration for HR and the
 * sign-off for the General manager. Appraisals only: never part of the
 * approvals inbox or "Waiting for a decision".
 */
export function reviewsToDo(d: DemoData, s: DemoState,
  part: ToDoPart = "all"): number {
  if (s.role === "it") return 0;
  const me = personFor(d, s.role);
  const want = (x: ToDoPart): boolean => part === "all" || part === x;
  let n = 0;
  for (const c of cycleViews(d, s)) {
    if (c.stage === "draft" || c.closed) continue;
    for (const r of reviewViews(d, s, c.spec.id)) {
      const ctx = { stage: c.stage, locked: c.locked,
        selfSubmitted: r.selfSent, managerSubmitted: r.managerSent };
      if (want("own") && r.employeeId === me && !r.selfSent &&
        apprMay("self-edit", ctx).ok) n += 1;
      if (want("team") && r.managerId === me && teamRateNow(r)) n += 1;
    }
    if (want("cycle") && s.role === "hr" && c.stage === "calibration") {
      n += 1;
    }
    if (want("cycle") && s.role === "gm" && c.stage === "signoff") n += 1;
  }
  return n;
}

/** The cycle most pages open on for this viewer (current cycle). */
export const focusCycle = (d: DemoData, s: DemoState) =>
  currentCycle(d, s);
