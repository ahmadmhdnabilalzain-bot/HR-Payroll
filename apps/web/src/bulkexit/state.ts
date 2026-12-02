import { EXIT_ROUTES } from "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { seatOfSession } from "../payrun/flow/model";
import { clean } from "../payrun/flow/state";
import {
  MAX_REF,
  idOf,
  isAmount,
  liveRows,
  paymentsOf,
  runOf,
  runState,
  type BookedRow,
  type BulkExitSlice,
  type ResettleRun,
  type RunLine,
} from "./model";

/**
 * The reducer for bulk settlements and resettlement runs. A refusal
 * returns the state as it was, so no audit line is written for it.
 * HR books batches, records payments made at exit and makes a run; the
 * General Manager signs a run off or declines it, and never the person
 * who made it; HR or the Finance seat records it as paid with the
 * reference the institution gave. Nothing here moves money.
 */
export type BulkExitAction =
  | { type: "bx-book"; rows: BookedRow[]; by: string; on: string }
  | { type: "bx-unbook"; id: string; by: string; on: string }
  | { type: "bx-pay"; employeeId: string; amount: number; ref: string;
    by: string; on: string }
  | { type: "bx-pay-undo"; id: string; by: string; on: string }
  | { type: "bx-run"; lines: RunLine[]; by: string; on: string }
  | { type: "bx-run-sign"; id: string; by: string; on: string }
  | { type: "bx-run-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "bx-run-paid"; id: string; by: string; on: string;
    ref: string }
  | { type: "bx-run-undo"; id: string; by: string; on: string };

export const BULK_EXIT_ACTIONS = ["bx-book", "bx-unbook", "bx-pay",
  "bx-pay-undo", "bx-run", "bx-run-sign", "bx-run-decline",
  "bx-run-paid", "bx-run-undo"] as const;

type Host = BulkExitSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };
type B = BulkExitSlice["bulkExit"];

const put = <S extends Host>(s: S, b: Partial<B>): S =>
  ({ ...s, bulkExit: { ...s.bulkExit, ...b } });

const isRoute = (x: string): boolean =>
  (EXIT_ROUTES as readonly string[]).includes(x);

const goodFils = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;

/** A booked row is whole and adds up; anything else is refused. */
function goodRow(r: BookedRow): boolean {
  return r.employeeId !== "" && /^\d{4}-\d{2}-\d{2}$/.test(r.lastDay) &&
    isRoute(r.reason) && goodFils(r.unpaidLeaveDays) &&
    goodFils(r.unusedLeaveHundredths) && goodFils(r.gratuity) &&
    goodFils(r.leavePay) && r.total === r.gratuity + r.leavePay;
}

function book<S extends Host>(s: S, a: Extract<BulkExitAction,
  { type: "bx-book" }>): S {
  const b = s.bulkExit;
  const ids = a.rows.map((r) => r.employeeId);
  const taken = new Set(liveRows(b).map((r) => r.employeeId));
  if (a.rows.length === 0 || !a.rows.every(goodRow) ||
    new Set(ids).size !== ids.length || ids.some((x) => taken.has(x))) {
    return s;
  }
  return put(s, { batches: [...b.batches, { id: idOf("BS", b.seq.batch),
    rows: a.rows, booked: { by: a.by, on: a.on }, undone: null }],
  seq: { ...b.seq, batch: b.seq.batch + 1 } });
}

/** A batch is taken back by its booker while nobody in it has a
 * payment or a run on record. */
function unbook<S extends Host>(s: S, id: string, by: string, on: string)
  : S {
  const b = s.bulkExit;
  const x = b.batches.find((y) => y.id === id);
  if (x === undefined || x.undone !== null || x.booked.by !== by) return s;
  if (x.rows.some((r) => paymentsOf(b, r.employeeId).length > 0 ||
    runOf(b, r.employeeId) !== undefined)) return s;
  return put(s, { batches: b.batches.map((y) => y.id === id
    ? { ...y, undone: { by, on } } : y) });
}

function makeRun<S extends Host>(s: S, a: Extract<BulkExitAction,
  { type: "bx-run" }>): S {
  const b = s.bulkExit;
  const ids = a.lines.map((l) => l.employeeId);
  if (a.lines.length === 0 || new Set(ids).size !== ids.length ||
    !a.lines.every((l) => isAmount(l.amount)) ||
    ids.some((x) => runOf(b, x) !== undefined)) return s;
  const run: ResettleRun = { id: idOf("RS", b.seq.run), lines: a.lines,
    made: { by: a.by, on: a.on }, signed: null, declined: null,
    paid: null };
  return put(s, { runs: [...b.runs, run],
    seq: { ...b.seq, run: b.seq.run + 1 } });
}

const swapRun = (b: B, id: string, f: (r: ResettleRun) => ResettleRun)
  : Partial<B> => ({ runs: b.runs.map((r) => r.id === id ? f(r) : r) });

function runStep<S extends Host>(s: S, a: BulkExitAction): S {
  const b = s.bulkExit;
  const seat = seatOfSession(s);
  const r = "id" in a ? b.runs.find((x) => x.id === a.id) : undefined;
  if (r === undefined) return s;
  const st = runState(r);
  switch (a.type) {
    case "bx-run-sign":
      if (seat !== "gm" || st !== "waiting" || a.by === r.made.by) return s;
      return put(s, swapRun(b, a.id, (x) => ({ ...x,
        signed: { by: a.by, on: a.on } })));
    case "bx-run-decline": {
      // One reason for the whole run (decline-reason.ts), kept trimmed.
      if (seat !== "gm" || st !== "waiting" || a.by === r.made.by ||
        !isDeclineReason(a.reason)) return s;
      return put(s, swapRun(b, a.id, (x) => ({ ...x,
        declined: { by: a.by, on: a.on, reason: cleanReason(a.reason) } })));
    }
    case "bx-run-paid": {
      const ref = clean(a.ref, MAX_REF);
      if ((seat !== "hr" && seat !== "finance") || st !== "signed-off" ||
        ref.length < 2) return s;
      return put(s, swapRun(b, a.id, (x) => ({ ...x,
        paid: { by: a.by, on: a.on, ref } })));
    }
    case "bx-run-undo":
      if (st === "signed-off" && r.signed?.by === a.by) {
        return put(s, swapRun(b, a.id, (x) => ({ ...x, signed: null })));
      }
      // A declined run's people may be in a later run: no undo then.
      if (st === "declined" && r.declined?.by === a.by &&
        r.lines.every((l) => runOf(b, l.employeeId) === undefined)) {
        return put(s, swapRun(b, a.id, (x) => ({ ...x, declined: null })));
      }
      return s;
    default:
      return s;
  }
}

export function reduceBulkExit<S extends Host>(s: S, a: BulkExitAction)
  : S {
  const seat = seatOfSession(s);
  const b = s.bulkExit;
  switch (a.type) {
    case "bx-book": return seat === "hr" ? book(s, a) : s;
    case "bx-unbook": return seat === "hr" ? unbook(s, a.id, a.by, a.on)
      : s;
    case "bx-pay": {
      const ref = clean(a.ref, MAX_REF);
      if (seat !== "hr" || !isAmount(a.amount) || ref.length < 2 ||
        a.employeeId === "" || runOf(b, a.employeeId) !== undefined) {
        return s;
      }
      return put(s, { payments: [...b.payments, { id: idOf("XP",
        b.seq.pay), employeeId: a.employeeId, amount: a.amount, ref,
      made: { by: a.by, on: a.on }, undone: null }],
      seq: { ...b.seq, pay: b.seq.pay + 1 } });
    }
    case "bx-pay-undo": {
      const p = b.payments.find((x) => x.id === a.id);
      if (seat !== "hr" || p === undefined || p.undone !== null ||
        p.made.by !== a.by || runOf(b, p.employeeId) !== undefined) {
        return s;
      }
      return put(s, { payments: b.payments.map((x) => x.id === a.id
        ? { ...x, undone: { by: a.by, on: a.on } } : x) });
    }
    case "bx-run": return seat === "hr" ? makeRun(s, a) : s;
    default: return runStep(s, a);
  }
}
