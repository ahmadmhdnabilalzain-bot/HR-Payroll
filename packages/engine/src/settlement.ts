import { EngineError } from "./errors";
import {
  calculateGratuity,
  type GratuityInput,
  type GratuityOutcome,
} from "./gratuity";
import {
  fixedParam,
  intParam,
  roundingParam,
} from "./gratuity-params";
import type { LeaveShare } from "./leave-accrual";
import { add, mulDiv, type Fils } from "./money";
import { selectPack } from "./rules/select";
import type { ParamValue, RulePack } from "./rules/types";
import { TraceBuilder } from "./trace";
import type { Traced } from "./trace-types";

export interface SettlementInput {
  gratuity: GratuityInput;
  /**
   * Unused annual leave: whole days, or an exact share of a day
   * (`{ num, den }`, from `unusedLeaveAtExit`). One rule for both: leave
   * pay is basic / divisor x days, rounded once in fils (LEDGER 24bg).
   */
  unusedLeaveDays: number | LeaveShare;
}

export interface SettlementResult {
  gratuity: Fils;
  /** Why the gratuity is what it is, carried from the gratuity result. */
  outcome: GratuityOutcome;
  reason: string;
  leavePay: Fils;
  total: Fils;
  notComputed: string[];
}

/** No sourced rule exists for these yet; they are never guessed. */
const NOT_COMPUTED = ["notice pay", "deductions", "other dues"];

/** Whole days as a share; a share is checked and kept as it is. */
function shareOf(days: number | LeaveShare): LeaveShare {
  if (typeof days !== "number") {
    if (days.den <= 0n || days.num < 0n) {
      throw new EngineError(
        "INVALID_LEAVE_DAYS",
        "unused leave must be a share of at least 0 over a positive " +
          "denominator",
        { value: `${days.num}/${days.den}` },
      );
    }
    return days;
  }
  assertLeaveDays(days);
  return { num: BigInt(days), den: 1n };
}

function assertLeaveDays(days: number): void {
  if (!Number.isSafeInteger(days) || days < 0) {
    throw new EngineError(
      "INVALID_LEAVE_DAYS",
      "unused leave days must be a whole number of at least 0",
      { value: String(days) },
    );
  }
}

export function calculateSettlement(
  input: SettlementInput,
  packs: readonly RulePack[],
  overrides?: Record<string, ParamValue>,
): Traced<SettlementResult> {
  const share = shareOf(input.unusedLeaveDays);
  const g = calculateGratuity(input.gratuity, packs, overrides);
  const pack = selectPack(packs, input.gratuity.lastWorkingDate);
  const base = fixedParam(pack, "leavePayBase", overrides, "basic");
  const divisor = intParam(pack, "leavePayDivisor", overrides, 1);
  const mode = roundingParam(pack, overrides);
  const basic = input.gratuity.lastBasicMonthly;
  const leavePay = mulDiv(basic, share.num, share.den * divisor.v, mode.v);
  const total = add(g.value.amount, leavePay);
  const t = new TraceBuilder();
  g.trace.forEach((l) => t.add(l));
  t.add({
    id: "leave.pay", label: "Unused leave pay",
    formula: "lastBasicMonthly / leavePayDivisor * unusedLeaveDays, " +
      "rounded once",
    inputs: { lastBasicMonthly: String(basic),
      leavePayDivisor: String(divisor.v),
      unusedLeaveDays: share.den === 1n ? String(share.num)
        : `${share.num}/${share.den}`, leavePayBase: base.v,
      roundingMode: mode.v },
    result: String(leavePay),
    rules: [base.rule, divisor.rule, mode.rule],
  });
  t.add({
    id: "settlement.total",
    label: "Computed total (excludes notice pay, deductions and other dues)",
    formula: "gratuity + leavePay",
    inputs: { gratuity: String(g.value.amount),
      leavePay: String(leavePay) },
    result: String(total), rules: [],
  });
  return {
    value: { gratuity: g.value.amount, outcome: g.value.outcome,
      reason: g.value.reason, leavePay, total,
      notComputed: [...NOT_COMPUTED] },
    trace: t.lines(),
  };
}
