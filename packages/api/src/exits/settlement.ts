import type {
  Settlement,
  TraceLine,
  WorkerClass,
} from "@payroll/contract";
import {
  calculateSettlement,
  EngineError,
  explainTrace,
  GRATUITY_PACKS,
  type Fils,
  type LeaveShare,
} from "@payroll/engine";
import { CodedError } from "../coded-error";
import { toMoney } from "../db/money";

/** `toMoney` refusals: shown as a refused settlement, not a 500. */
const WIRE_CODES = ["AMOUNT_TOO_LARGE", "NEGATIVE_AMOUNT"];

export interface ExitSettlementInput {
  joiningDate: string;
  lastWorkingDate: string;
  workerClass: WorkerClass;
  /** The stored recurring monthly basic, never a one-off or override. */
  lastBasicMonthly: Fils;
  /** Whole days entered, or the exact share derived from records. */
  unusedLeaveDays: number | LeaveShare;
  /** The derivation of a share, put before the leave pay line. */
  accrued?: TraceLine;
  serviceUnpaidLeaveDays: number;
}

/**
 * Pure: the final settlement exactly as `calculateSettlement` returns
 * it, in wire money. The engine's `notComputed` list is passed through
 * untouched. An engine refusal (GCC national, old law, bad input)
 * becomes a `refused` settlement, never an error. It takes no exit
 * kind: resignation rules are not found in Decree-Law 33 of 2021, so
 * the kind never changes the amount (Ruling 10). Nothing is deducted.
 */
export function computeExitSettlement(i: ExitSettlementInput): Settlement {
  try {
    const r = calculateSettlement({ gratuity: {
      joiningDate: i.joiningDate, lastWorkingDate: i.lastWorkingDate,
      unpaidLeaveDays: i.serviceUnpaidLeaveDays,
      lastBasicMonthly: i.lastBasicMonthly, workerClass: i.workerClass },
    unusedLeaveDays: i.unusedLeaveDays }, GRATUITY_PACKS);
    const v = r.value;
    // The derivation of an accrued share goes before the pay line.
    const trace = i.accrued === undefined ? r.trace
      : r.trace.flatMap((l) => l.id === "leave.pay" ? [i.accrued!, l] : [l]);
    return { status: "computed", gratuity: toMoney(v.gratuity),
      leavePay: toMoney(v.leavePay), total: toMoney(v.total),
      outcome: v.outcome, reason: v.reason, notComputed: v.notComputed,
      trace, explanation: { en: explainTrace(trace, "en"),
        ar: explainTrace(trace, "ar"), arReviewed: false },
      includedInSif: false };
  } catch (e) {
    if (e instanceof EngineError) {
      return { status: "refused", code: e.code, message: e.message };
    }
    if (e instanceof CodedError && WIRE_CODES.includes(e.code)) {
      return { status: "refused", code: e.code,
        message: "the amount does not fit the money format" };
    }
    throw e;
  }
}
