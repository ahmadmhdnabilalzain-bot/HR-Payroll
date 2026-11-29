import {
  type TraceLine,
  type WorkerClass,
} from "@payroll/contract";
import {
  calculateSettlement,
  EngineError,
  explainTrace,
  GRATUITY_PACKS,
  type Fils,
  type LeaveShare,
  type GratuityOutcome,
} from "@payroll/engine";

/** Pure: a leaver's final settlement, shown on the payslip only. */
export type ComputedSettlement =
  | {
    status: "computed";
    gratuity: Fils;
    leavePay: Fils;
    total: Fils;
    outcome: GratuityOutcome;
    reason: string;
    notComputed: string[];
    trace: TraceLine[];
    explanation: { en: string; ar: string; arReviewed: false };
    includedInSif: false;
  }
  | { status: "refused"; code: string; message: string };

export interface Leaver {
  joiningDate: string;
  lastWorkingDate: string;
  workerClass: WorkerClass;
}

/**
 * Gratuity and unused leave pay through the engine. `basic` is the
 * stored recurring basic (never a run override); the service unpaid
 * count and the unused leave (whole days entered, or an exact share
 * derived from records) come from the caller, which refuses a leaver
 * without them. An engine refusal
 * (old law, GCC national, ...) becomes a "refused" settlement, not an
 * error. Not added to gross and not put in the SIF.
 */
export function settle(l: Leaver, basic: Fils, serviceUnpaidDays: number,
  unusedLeaveDays: number | LeaveShare, accrued?: TraceLine)
  : ComputedSettlement {
  try {
    const r = calculateSettlement({ gratuity: {
      joiningDate: l.joiningDate, lastWorkingDate: l.lastWorkingDate,
      unpaidLeaveDays: serviceUnpaidDays, lastBasicMonthly: basic,
      workerClass: l.workerClass }, unusedLeaveDays }, GRATUITY_PACKS);
    const v = r.value;
    // The derivation of an accrued share goes before the pay line.
    const trace = accrued === undefined ? r.trace : r.trace.flatMap((l) =>
      l.id === "leave.pay" ? [accrued, l] : [l]);
    return {
      status: "computed", gratuity: v.gratuity, leavePay: v.leavePay,
      total: v.total, outcome: v.outcome, reason: v.reason,
      notComputed: [...v.notComputed],
      trace,
      explanation: { en: explainTrace(trace, "en"),
        ar: explainTrace(trace, "ar"), arReviewed: false },
      includedInSif: false,
    };
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    return { status: "refused", code: e.code, message: e.message };
  }
}
