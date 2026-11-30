import type { CloseStepId } from "@payroll/engine";

/** Who ticked a step, when, kept in a close's snapshot. */
export interface CloseSnapshotStep {
  step: CloseStepId;
  by: string;
  on: string;
}

/**
 * The close's own steps (LEDGER 24dm, FIN-009). They never carry seq,
 * by or on (books/types.ts adds them) and never an amount. The month's
 * lock itself moves through the ledger's period-ask and period-decide
 * (ledger/periods.ts): `close-ask` and `close-reopen` are the record
 * beside them, so the checklist as it stood stays in the history.
 */
export type CloseEvent =
  /** A step ticked (done) or un-ticked (not done). */
  | { kind: "close-step"; period: string; step: CloseStepId;
    done: boolean }
  /** Ask to soft close or close a month; the checklist as it stood. */
  | { kind: "close-ask"; period: string; to: "soft-closed" | "closed";
    reason: string; snapshot: CloseSnapshotStep[]; blocked: number }
  /** Ask to reopen a soft-closed month, with a reason. */
  | { kind: "close-reopen"; period: string; reason: string }
  /** A note on a month's close. */
  | { kind: "close-note"; period: string; text: string };
