import type { ExitRoute } from "@payroll/engine";

/**
 * Bulk final settlements and the resettlement run (LEDGER 24da rows 26
 * and 27). The state holds what a person did: a batch of settlements
 * booked from an imported file (the inputs and the engine's figures,
 * so any line can be worked out again), payments recorded as made at
 * exit, and resettlement runs that pay the balance still due. A
 * resettlement run is a second payment, so it is never a payroll
 * (24ba): it has its own id, its own sign-off and its own file, and it
 * never changes the month's pay run or its totals.
 *
 * Money is whole fils in a safe integer (the state is kept as JSON).
 */
export interface BookedRow {
  employeeId: string;
  lastDay: string;
  reason: ExitRoute;
  unpaidLeaveDays: number;
  unusedLeaveHundredths: number;
  gratuity: number;
  leavePay: number;
  total: number;
}

export interface Stamp { by: string; on: string }

export interface SettleBatch {
  id: string;
  rows: BookedRow[];
  booked: Stamp;
  /** Taken back by the person who booked it; kept on record. */
  undone: Stamp | null;
}

/** A payment a person recorded as made to a leaver at exit. */
export interface ExitPayment {
  id: string;
  employeeId: string;
  amount: number;
  ref: string;
  made: Stamp;
  undone: Stamp | null;
}

export interface RunLine { employeeId: string; amount: number }

export interface ResettleRun {
  id: string;
  lines: RunLine[];
  made: Stamp;
  signed: Stamp | null;
  declined: (Stamp & { reason: string }) | null;
  paid: (Stamp & { ref: string }) | null;
}

export interface BulkExitSlice {
  bulkExit: {
    batches: SettleBatch[];
    payments: ExitPayment[];
    runs: ResettleRun[];
    seq: { batch: number; pay: number; run: number };
  };
}

export const BULK_EXIT_INITIAL: BulkExitSlice = {
  bulkExit: { batches: [], payments: [], runs: [],
    seq: { batch: 1, pay: 1, run: 1 } },
};

export type RunState = "waiting" | "signed-off" | "paid" | "declined";

export function runState(r: ResettleRun): RunState {
  if (r.declined !== null) return "declined";
  if (r.paid !== null) return "paid";
  return r.signed === null ? "waiting" : "signed-off";
}

export const MAX_REF = 80;
export const MAX_REASON = 200;

export const idOf = (prefix: string, n: number): string =>
  `${prefix}-${String(n).padStart(4, "0")}`;

/** True for whole fils a person may enter (above zero, safe). */
export const isAmount = (n: number): boolean =>
  Number.isSafeInteger(n) && n > 0 && n < 1e15;

/** The rows of batches still on record (not taken back). */
export function liveRows(b: BulkExitSlice["bulkExit"])
  : (BookedRow & { batch: string })[] {
  return b.batches.filter((x) => x.undone === null)
    .flatMap((x) => x.rows.map((r) => ({ ...r, batch: x.id })));
}

/** Payments still on record for a person. */
export function paymentsOf(b: BulkExitSlice["bulkExit"], id: string)
  : ExitPayment[] {
  return b.payments.filter((p) => p.employeeId === id &&
    p.undone === null);
}

/** Runs that still count (waiting, signed off or paid). */
export const liveRuns = (b: BulkExitSlice["bulkExit"]): ResettleRun[] =>
  b.runs.filter((r) => r.declined === null);

/** The run a person's balance is in now, if any. */
export function runOf(b: BulkExitSlice["bulkExit"], id: string)
  : ResettleRun | undefined {
  return liveRuns(b).find((r) => r.lines.some((l) => l.employeeId === id));
}
