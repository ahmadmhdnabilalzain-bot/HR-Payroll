import { isDeclineReason } from "../demo/decline-reason";
import {
  canMovePeriod,
  type PeriodStatus,
} from "@payroll/engine";

/**
 * Period locks (spec 3.3). A month has one of three states: open,
 * soft-closed (a close-period holder may still post; it can reopen
 * with a reason and a second person) and closed (final: adjustments go
 * to the next open month, tagged with the month they belong to).
 *
 * The demo starts with September and earlier closed (its pay run and
 * reconciliation are signed off) and October on open. Every move
 * is a request by one person and a decision by another; this file
 * folds the log of those into the state of each month. Pure.
 */
export const CLOSED_BEFORE = "2026-10";

/** The months the Periods page lists, oldest first. */
export const LISTED_PERIODS: readonly string[] = ["2026-08", "2026-09",
  "2026-10", "2026-11", "2026-12"];

export interface PeriodAsk {
  seq: number;
  by: string;
  on: string;
  period: string;
  to: PeriodStatus;
  reason: string;
  /** The ids of the system journals already posted when it was asked.
   * They keep the month they were posted in when it moves later. */
  posted: readonly string[];
}

export interface PeriodDecision {
  seq: number;
  by: string;
  on: string;
  of: number;
  verdict: "sign" | "decline";
  note: string;
}

export type PeriodItem =
  | ({ kind: "period-ask" } & PeriodAsk)
  | ({ kind: "period-decide" } & PeriodDecision);

/** Any log that may hold period entries among others. */
export type AnyLog = readonly { kind: string; seq: number }[];

export const periodItems = (log: AnyLog): PeriodItem[] =>
  log.filter((e): e is PeriodItem & { kind: string } =>
    e.kind === "period-ask" || e.kind === "period-decide") as PeriodItem[];

export const baseStatus = (period: string): PeriodStatus =>
  period < CLOSED_BEFORE ? "closed" : "open";

/** A function that says what each month is, after the signed moves. */
export function statusesOf(all: AnyLog)
  : (period: string) => PeriodStatus {
  const log = periodItems(all);
  const now = new Map<string, PeriodStatus>();
  const asks = new Map<number, PeriodAsk>();
  for (const e of log) {
    if (e.kind === "period-ask") {
      asks.set(e.seq, e);
      continue;
    }
    const ask = asks.get(e.of);
    if (ask === undefined || e.verdict !== "sign") continue;
    const from = now.get(ask.period) ?? baseStatus(ask.period);
    if (canMovePeriod(from, ask.to)) now.set(ask.period, ask.to);
  }
  return (p) => now.get(p) ?? baseStatus(p);
}

/** The asks nobody has decided yet, oldest first. */
export function waitingAsks(all: AnyLog): PeriodAsk[] {
  const log = periodItems(all);
  const decided = new Set(log.flatMap((e) =>
    e.kind === "period-decide" ? [e.of] : []));
  return log.flatMap((e) => e.kind === "period-ask" &&
    !decided.has(e.seq) ? [e] : []);
}

/** The reasons a step is refused; `words.ts` says each in en and ar. */
export type Why = "closed-final" | "bad-move" | "already-waiting" |
  "need-reason" | "no-request" | "already-decided" | "same-person" |
  "need-decline-reason" | "unbalanced" | "too-few-lines" | "line-sides" |
  "no-account" | "closed-month" | "soft-closed-month" | "no-open-month" |
  "bad-date" | "no-journal" | "already-reversed" | "is-reversal" |
  "not-waiting" | "bad-amount" | "no-run" | "already-paid" |
  "map-invalid" | "map-nothing" | "map-waiting";

/** Why a move may not be asked for, or null when it may. */
export function whyNotAsk(log: AnyLog, period: string,
  to: PeriodStatus, reason: string): Why | null {
  const from = statusesOf(log)(period);
  if (!canMovePeriod(from, to)) {
    return from === "closed" ? "closed-final" : "bad-move";
  }
  if (waitingAsks(log).some((x) => x.period === period)) {
    return "already-waiting";
  }
  return reason.trim().length < 3 ? "need-reason" : null;
}

/** Why a decision may not be made, or null when it may. */
export function whyNotDecide(all: AnyLog, by: string,
  of: number, verdict: "sign" | "decline", note: string): Why | null {
  const log = periodItems(all);
  const ask = log.find((e): e is { kind: "period-ask" } & PeriodAsk =>
    e.kind === "period-ask" && e.seq === of);
  if (ask === undefined) return "no-request";
  if (log.some((e) => e.kind === "period-decide" && e.of === of)) {
    return "already-decided";
  }
  if (ask.by === by) return "same-person";
  return verdict === "decline" && !isDeclineReason(note)
    ? "need-decline-reason" : null;
}
