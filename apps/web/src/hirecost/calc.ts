import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { budgetRows } from "../people/hiring/model";
import { candViews, type CandView } from "../recruiting/log";
import { reqViews, type ReqView } from "../recruiting/reqs";
import {
  addMonths,
  byKind,
  live,
  perHire,
  sum,
  type ByKind,
  type CostRec,
  type Review,
} from "./model";

/**
 * What the screens read: totals per requisition, per department and
 * per month, set beside the hiring budget (read through the budget
 * selector, never changed), and the candidates whose retention date
 * has passed under the client's own setting. Pure.
 */
type S = DemoState;

export interface ReqCost {
  req: ReqView;
  records: CostRec[];
  total: number;
  kinds: ByKind;
  hires: CandView[];
  perHire: number | null;
}

export function hiredOf(d: DemoData, s: S): CandView[] {
  return candViews(d, s).filter((c) => c.stageNow === "hired");
}

export function reqCosts(d: DemoData, s: S, recs: readonly CostRec[]):
  ReqCost[] {
  const hired = hiredOf(d, s);
  return reqViews(d, s).map((req): ReqCost => {
    const records = recs.filter((r) => r.reqKey === req.key);
    const hires = hired.filter((c) => c.requisitionId === req.key);
    const total = sum(records);
    return { req, records, total, kinds: byKind(records), hires,
      perHire: perHire(total, hires.length) };
  });
}

/** One hire's own costs: the records that name the person. */
export const costOfHire = (recs: readonly CostRec[], candId: string):
  number => sum(recs.filter((r) => r.hire === candId));

export interface DeptRow {
  departmentId: string;
  text: string;
  total: number;
  hires: number;
  perHire: number | null;
  /** The first-year cost of the department's budgeted positions. */
  budget: number;
  /** Cost of hire as basis points of that budget; null without one. */
  shareBps: number | null;
}

export function deptRows(d: DemoData, s: S, recs: readonly CostRec[]):
  DeptRow[] {
  const reqs = reqCosts(d, s, recs);
  const budget = new Map<string, number>();
  for (const b of budgetRows(d, s)) {
    budget.set(b.departmentId, (budget.get(b.departmentId) ?? 0) +
      Number(b.cost.firstYear));
  }
  const seen = new Map<string, DeptRow>();
  for (const r of reqs) {
    const k = r.req.departmentId;
    const row = seen.get(k) ?? { departmentId: k,
      text: r.req.departmentText, total: 0, hires: 0, perHire: null,
      budget: budget.get(k) ?? 0, shareBps: null };
    row.total += r.total;
    row.hires += r.hires.length;
    seen.set(k, row);
  }
  return [...seen.values()].map((row) => ({ ...row,
    perHire: perHire(row.total, row.hires),
    shareBps: row.budget <= 0 ? null
      : Math.round((row.total * 10000) / row.budget) }))
    .sort((a, b) => a.text.localeCompare(b.text));
}

export interface MonthRow { month: string; total: number; hires: number;
  perHire: number | null }

export function monthRows(d: DemoData, s: S, recs: readonly CostRec[]):
  MonthRow[] {
  const out = new Map<string, MonthRow>();
  const row = (m: string): MonthRow => {
    const x = out.get(m) ?? { month: m, total: 0, hires: 0,
      perHire: null };
    out.set(m, x);
    return x;
  };
  for (const r of recs.filter(live)) row(r.on.slice(0, 7)).total += r.fils;
  const mine = new Set(reqViews(d, s).map((r) => r.key));
  for (const c of hiredOf(d, s)) {
    if (mine.has(c.requisitionId)) row(c.sinceIso.slice(0, 7)).hires += 1;
  }
  return [...out.values()].map((x) => ({ ...x,
    perHire: perHire(x.total, x.hires) }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

/**
 * Sample records, for the pages to show beside the client's own: fixed
 * fictional figures on the first requisitions, never saved, never in
 * a total unless the viewer asks for them.
 */
export function sampleRecords(d: DemoData, s: S): CostRec[] {
  const day = d.hiring.asOf;
  const shape: [CostRec["kind"], number, number][] = [
    ["agency", 1_800_000, 0], ["advert", 240_000, 0],
    ["interview", 0, 360], ["relocation", 950_000, 0],
    ["other", 120_000, 0]];
  return reqViews(d, s).slice(0, 3).flatMap((r, i) =>
    shape.slice(0, 2 + i).map(([kind, fils, minutes], j): CostRec => ({
      id: `sample-${r.key}-${String(j)}`, reqKey: r.key, hire: "", kind,
      fils: kind === "interview" ? 2_100_00 : fils, minutes,
      rateFils: kind === "interview" ? 35_000 : 0, note: "",
      on: addMonths(day, -(i + j) % 3), by: "sample", voided: null })));
}

// ---------------------------------------------------------------
// Candidate data retention
// ---------------------------------------------------------------

export interface DueRow {
  cand: CandView;
  req: ReqView;
  closedOn: string;
  lastOn: string;
  dueOn: string;
  review: Review | undefined;
}

/** The day a requisition closed (filled), from its own steps. */
export function closedOn(r: ReqView): string | null {
  if (r.status !== "filled") return null;
  const e = r.request.events.filter((x) => x.to === "filled").at(-1);
  return e === undefined ? null : e.on.iso;
}

export function lastActivity(c: CandView): string {
  const days = [c.appliedIso, c.sinceIso.slice(0, 10),
    ...c.notes.map((n) => n.on.slice(0, 10)),
    ...c.decisions.map((n) => n.on.slice(0, 10)),
    ...c.messages.map((n) => n.on.slice(0, 10))];
  return days.reduce((a, b) => (b > a ? b : a));
}

/**
 * Candidates whose retention date has passed: the later of the day the
 * requisition closed and the candidate's last activity, plus the
 * client's own months. Nobody is due while no period is set. People
 * hired (their data moved to a personnel file), people still in a live
 * stage, and people in the talent pool with consent are not listed.
 */
export function dueList(d: DemoData, s: S, months: number | null,
  reviews: Readonly<Record<string, Review>>): DueRow[] {
  if (months === null) return [];
  const reqs = reqViews(d, s);
  const today = d.hiring.asOf;
  return candViews(d, s).flatMap((cand): DueRow[] => {
    const req = reqs.find((r) => r.key === cand.requisitionId);
    const closed = req === undefined ? null : closedOn(req);
    if (req === undefined || closed === null || cand.stageNow === "hired" ||
      cand.poolNow) return [];
    const lastOn = lastActivity(cand);
    const base = lastOn > closed ? lastOn : closed;
    const dueOn = addMonths(base, months);
    const review = reviews[cand.id];
    if (dueOn > today) return [];
    if (review !== undefined && review.on.slice(0, 10) >= dueOn) return [];
    return [{ cand, req, closedOn: closed, lastOn, dueOn, review }];
  });
}

/** Candidates a decision was recorded for, newest first. */
export function decided(d: DemoData, s: S,
  reviews: Readonly<Record<string, Review>>):
  { cand: CandView; review: Review }[] {
  return candViews(d, s).flatMap((cand) => {
    const review = reviews[cand.id];
    return review === undefined ? [] : [{ cand, review }];
  }).sort((a, b) => b.review.on.localeCompare(a.review.on));
}
