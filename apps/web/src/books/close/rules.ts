import {
  CLOSE_STEP_IDS,
  closeBlockedCount,
  closeReady,
  closeWhyNotTick,
  type CloseEvidence,
  type CloseStepId,
} from "@payroll/engine";
import { statusesOf, whyNotAsk, whyNotDecide } from "../../ledger/periods";
import type { LedgerEvent } from "../../ledger/state";
import type { BooksDraftEvent, BooksEvent } from "../types";
import { checklistOf, closeEvents } from "./model";
import type { CloseEvent } from "./events";

/** What the rule may also look at: the books' evidence per step and
 * the ledger's log (for the month's lock). Without them only the books'
 * own log is read: the order, the reasons and the snapshot. */
export interface CloseCtx {
  evidence?: Readonly<Record<CloseStepId, CloseEvidence>>;
  ledgerLog?: readonly LedgerEvent[];
}

export type CloseWhy =
  | "close.order" | "close.evidence" | "close.problem"
  | "close.dependents" | "close.already" | "close.not-ticked"
  | "close.closed" | "close.blocked" | "close.notready"
  | "close.need-reason" | "close.need-text" | "close.bad-step"
  | "close.ledger.closed-final" | "close.ledger.bad-move"
  | "close.ledger.already-waiting" | "close.ledger.other"
  | "close.same-person" | "close.no-request" | "close.need-decline-reason";

const isClose = (e: BooksDraftEvent): e is BooksDraftEvent & CloseEvent =>
  e.kind === "close-step" || e.kind === "close-ask" ||
  e.kind === "close-reopen" || e.kind === "close-note";

const LEDGER: Record<string, CloseWhy> = {
  "closed-final": "close.ledger.closed-final",
  "bad-move": "close.ledger.bad-move",
  "already-waiting": "close.ledger.already-waiting" };

/** The ledger's own refusal of a lock move, in the close's code. */
function lockWhy(c: CloseCtx, period: string, to: "open" |
  "soft-closed" | "closed", reason: string): CloseWhy | null {
  if (c.ledgerLog === undefined) return null;
  const w = whyNotAsk(c.ledgerLog, period, to, reason);
  return w === null || w === "need-reason" ? null
    : LEDGER[w] ?? "close.ledger.other";
}

/**
 * Why a close step may not be added to the books log, or null.
 * No step out of order; no step ticked while the books show it unmet
 * or in trouble; no close with a blocked step or an unfinished list;
 * a reason of three letters or more to ask or reopen; a closed month
 * takes no more ticks. Soft close comes first, then close: the ledger's
 * own lock refuses `closed` from `open`.
 */
export function whyNotClose(log: readonly BooksEvent[],
  e: BooksDraftEvent, ctx: CloseCtx = {}): CloseWhy | null {
  if (!isClose(e)) return null;
  switch (e.kind) {
    case "close-step": {
      if (!(CLOSE_STEP_IDS as readonly string[]).includes(e.step)) {
        return "close.bad-step";
      }
      if (ctx.ledgerLog !== undefined &&
        statusesOf(ctx.ledgerLog)(e.period) === "closed") {
        return "close.closed";
      }
      return closeWhyNotTick(checklistOf(log, e.period, ctx.evidence),
        e.step, e.done);
    }
    case "close-ask": {
      if (e.reason.trim().length < 3) return "close.need-reason";
      const lock = lockWhy(ctx, e.period, e.to, e.reason);
      if (lock !== null) return lock;
      const c = checklistOf(log, e.period, ctx.evidence);
      if (closeBlockedCount(c) > 0 || e.blocked > 0) return "close.blocked";
      const first = c.steps[0]?.tick !== null && c.steps[1]?.tick !== null;
      return (e.to === "closed" ? closeReady(c) : first) ? null
        : "close.notready";
    }
    case "close-reopen": {
      if (e.reason.trim().length < 3) return "close.need-reason";
      return lockWhy(ctx, e.period, "open", e.reason);
    }
    case "close-note":
      return e.text.trim().length < 1 ? "close.need-text" : null;
  }
}

/**
 * The second person: the General manager decides the close on the
 * Periods page with the ledger's own rule, so the one who asked can
 * never sign it. This is that rule for the close, in the close's codes.
 */
export function whyNotCloseSign(ledgerLog: readonly LedgerEvent[],
  by: string, askSeq: number, verdict: "sign" | "decline", note: string)
  : CloseWhy | null {
  const w = whyNotDecide(ledgerLog, by, askSeq, verdict, note);
  return w === null ? null : w === "same-person" ? "close.same-person"
    : w === "no-request" ? "close.no-request"
      : w === "need-decline-reason" ? "close.need-decline-reason"
        : "close.ledger.other";
}

/** Close events of a month, newest first, for the history list. */
export const historyOf = (log: readonly BooksEvent[], period: string) =>
  closeEvents(log).filter((e) => e.period === period &&
    e.kind !== "close-step").reverse();
