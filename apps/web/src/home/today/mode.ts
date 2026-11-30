import { daysBetween } from "@payroll/engine";
import type { Approval, PayCalendar } from "../../demo/data/types";
import type { PayStage } from "../payStage";

/**
 * Event modes on Home (U23): a pay event changes the ORDER of what
 * Home asks for, never its look. Derived from the demo date and the
 * run's own state, so it cannot disagree with the pay run.
 *  - payday: pay day is close and pay has not gone: what stops pay
 *    (Fix) comes before other decisions, and decisions that change
 *    pay come first among them;
 *  - audit: pay has gone (marked paid, or the date is past pay day):
 *    the dated record of what happened comes first, then what is
 *    still open;
 *  - normal: decisions, then fixes, then the digest.
 */
export type HomeMode = "normal" | "payday" | "audit";

/** Days before pay day that pay day mode starts (pay day included). */
export const PAYDAY_WINDOW = 5;

export type ColumnId = "decide" | "fix" | "digest";

export function homeMode(cal: Pick<PayCalendar, "asOf" | "payday">,
  stage: PayStage | null): HomeMode {
  const left = daysBetween(cal.asOf, cal.payday);
  if (stage === "paid" || left < 0) return "audit";
  return left <= PAYDAY_WINDOW ? "payday" : "normal";
}

/** The three Today columns, in the order the mode asks for. */
export function columnOrder(mode: HomeMode): ColumnId[] {
  if (mode === "payday") return ["fix", "decide", "digest"];
  if (mode === "audit") return ["digest", "fix", "decide"];
  return ["decide", "fix", "digest"];
}

/** Decisions that change what someone is paid this month. */
const PAY_KINDS: ReadonlySet<Approval["kind"]> = new Set(["pay-run",
  "overtime", "expense"]);

/**
 * Decisions in the mode's order: on pay day the ones that change pay
 * come first (stable otherwise, so the list keeps its own order).
 */
export function byMode<T extends Pick<Approval, "kind">>(list: readonly T[],
  mode: HomeMode): T[] {
  if (mode !== "payday") return [...list];
  return list.map((a, i) => ({ a, i })).sort((x, y) =>
    Number(PAY_KINDS.has(y.a.kind)) - Number(PAY_KINDS.has(x.a.kind)) ||
    x.i - y.i).map((x) => x.a);
}

/** Days from the demo date to pay day (negative once it has passed). */
export function daysToPay(cal: Pick<PayCalendar, "asOf" | "payday">)
  : number {
  return daysBetween(cal.asOf, cal.payday);
}
