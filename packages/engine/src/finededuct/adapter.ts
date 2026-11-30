import type { DeductionRequest } from "../payroll/types";
import type { FinePlan } from "./types";

/**
 * The planned fine lines as requests for the existing deduction
 * engine, kind "violation". That engine then applies its own caps and
 * consent checks on top of the company limit; this only hands over
 * what the company limit allows. `consentOnFile` is the caller's fact.
 */
export function toDeductionRequests(plan: FinePlan,
  consentOnFile: boolean): DeductionRequest[] {
  return plan.lines.map((l) => ({ ref: l.chargeId, kind: "violation",
    amount: l.taken, consentOnFile }));
}
