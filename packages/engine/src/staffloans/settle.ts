import { EngineError } from "../errors";
import type { Fils } from "../money";
import {
  projectedSchedule,
  type PayMonth,
  type ScheduleRow,
} from "./schedule";

export interface EarlySettlement {
  balanceBefore: Fils;
  balanceAfter: Fils;
  /** True when the repayment clears the loan. */
  cleared: boolean;
  /** The instalments left after the repayment, instalment unchanged. */
  schedule: ScheduleRow[];
  /** How many fewer instalments than before the repayment. */
  instalmentsSaved: number;
}

/**
 * An early repayment lowers the balance and shortens the schedule; the
 * instalment stays the same. A repayment above the balance is refused
 * rather than clipped, so nothing is taken that is not owed. Paying
 * the whole balance is an early settlement: the schedule is empty.
 */
export function earlySettlement(outstanding: Fils, repayment: Fils,
  instalment: Fils, from: PayMonth, maxRows: number): EarlySettlement {
  if (repayment <= 0n) {
    throw new EngineError("LOAN_REPAYMENT_NOT_POSITIVE",
      "A repayment must be more than zero", { repayment: String(repayment) });
  }
  if (repayment > outstanding) {
    throw new EngineError("LOAN_REPAYMENT_EXCEEDS_BALANCE",
      "A repayment cannot be more than the balance owed",
      { repayment: String(repayment), outstanding: String(outstanding) });
  }
  const balanceAfter = (outstanding - repayment) as Fils;
  const before = projectedSchedule(outstanding, instalment, from, maxRows);
  const schedule = projectedSchedule(balanceAfter, instalment, from, maxRows);
  return { balanceBefore: outstanding, balanceAfter,
    cleared: balanceAfter === 0n, schedule,
    instalmentsSaved: before.length - schedule.length };
}
