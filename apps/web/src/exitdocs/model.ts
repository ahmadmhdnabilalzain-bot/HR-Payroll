import {
  fils,
  routeDues,
  type ExitRoute,
  type Fils,
  type RouteDue,
  type RouteResult,
} from "@payroll/engine";
import type { OtherDues } from "../pay/pay-state";
import { liveDoc, type SettleDoc, type SettleLine } from "./state";
import type { DemoState } from "../demo/state";

/**
 * The settlement document's lines, worked out with no screen in it.
 * Gratuity and unused leave come from the settlement (they do not turn
 * on the route, DL Art 51); HR's other dues are added as they stand;
 * the route adds only what `routeDues` (engine) works out. A line the
 * sources do not support is "needs-hr" or "not-computed", never a
 * guess (docs/research/2026-11-29-uae-exit-and-termination.md).
 */
export interface SettlementFigures {
  gratuity: Fils;
  leavePay: Fils;
}

export interface DocInputs {
  route: ExitRoute;
  noticeDays: number;
  noticeServedDays: number;
  /** The last wage received (basic plus allowances), or null if the
   * contract salary is not on file. */
  wage: Fils | null;
  settlement: SettlementFigures;
  dues: OtherDues | undefined;
}

export interface Built {
  lines: SettleLine[];
  /** The settlement total (gratuity, leave, other dues) plus the
   * route's computed lines. */
  total: Fils;
  route: RouteResult | null;
  /** True where the daily divisor was assumed (owner to confirm). */
  assumed: boolean;
}

/** The notice HR may choose: Art 43(1), 30 to 90 days. */
export const NOTICE_MIN = 30;
export const NOTICE_MAX = 90;

/** The cancellation step in the leaver's checklist. */
export const CANCEL_ITEM = "visa-cancel";

const money = (id: string, kind: SettleLine["kind"], amount: Fils,
  text = ""): SettleLine => ({ id, kind, amount, status: "computed",
  direction: "to-employee", inTotal: true, text, basis: "" });

const fromDue = (d: RouteDue): SettleLine => ({ id: d.id, kind: "route",
  amount: d.amount, status: d.status, direction: d.direction,
  inTotal: d.inTotal, text: "", basis: d.basis });

export function buildDoc(i: DocInputs): Built {
  const lines: SettleLine[] = [
    { ...money("gratuity", "gratuity", i.settlement.gratuity),
      basis: "DL Art 51" },
    { ...money("leave", "leave", i.settlement.leavePay),
      basis: "DL Art 29(9), ER Art 19(2)" },
  ];
  if (i.dues !== undefined) {
    lines.push(money("dues", "dues", i.dues.amount, i.dues.reason));
  }
  const noticeWage = i.route === "resignation" || i.route === "notice" ||
    i.route === "probation";
  if (noticeWage) {
    lines.push({ id: "notice-wage", kind: "note", amount: null,
      status: "note", direction: "none", inTotal: false, text: "",
      basis: "DL Art 43(2)" });
  }
  const result = i.wage === null ? null : routeDues({ route: i.route,
    lastWageMonthly: i.wage, noticeDays: i.noticeDays,
    noticeServedDays: i.noticeServedDays }).value;
  const unserved = i.route === "probation" ? i.noticeServedDays < 14
    : i.noticeServedDays < i.noticeDays;
  if (result === null) {
    // The contract salary is not on file: the allowance is not worked
    // out, and the page says so instead of using a number.
    lines.push({ id: "allowance-unknown", kind: "route", amount: null,
      status: "needs-hr", direction: "none", inTotal: false, text: "",
      basis: "DL Art 43(3)" });
  } else {
    for (const d of result.dues) {
      if (d.id === "other-dues" && i.dues !== undefined) continue;
      lines.push(fromDue(d));
    }
  }
  const total = fils(lines.filter((l) => l.inTotal && l.amount !== null)
    .reduce((n, l) => n + (l.amount ?? 0n), 0n));
  return { lines, total, route: result,
    assumed: result !== null && unserved &&
      result.assumptions.length > 0 };
}

/** The document has gone out of date: the figures it was issued with
 * no longer match what the settlement says now. */
export function isStale(doc: SettleDoc, now: Built): boolean {
  return doc.total !== now.total || doc.lines.length !== now.lines.length ||
    doc.lines.some((l, n) => l.amount !== now.lines[n]?.amount);
}

export type DocState = "none" | "waiting" | "refused" | "signed";

export function stateOf(doc: SettleDoc | null): DocState {
  if (doc === null) return "none";
  if (doc.sign !== null) return "signed";
  return doc.refusal !== null ? "refused" : "waiting";
}

/** May the cancellation step be done? Only once the person has signed
 * the settlement document (owner ruling 24cc). */
export const cancellationOpen = (s: Pick<DemoState, "settleDocs">,
  employeeId: string): boolean =>
  stateOf(liveDoc(s, employeeId)) === "signed";

/** Why a leaver's checklist item is locked, or null. */
export function lockedBy(itemKey: string, s: Pick<DemoState,
  "settleDocs">, employeeId: string): DocState | null {
  if (itemKey !== CANCEL_ITEM) return null;
  const st = stateOf(liveDoc(s, employeeId));
  return st === "signed" ? null : st;
}
