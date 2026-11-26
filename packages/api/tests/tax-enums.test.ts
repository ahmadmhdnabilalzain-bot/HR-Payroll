import {
  Decision17Outcome,
  Emirate,
  EmployeeExpenseCase,
  RuleStatusSchema,
  VatTreatment,
} from "@payroll/contract";
import {
  EMIRATES,
  EMPLOYEE_EXPENSE_CASES,
  type EmployeeExpenseOutcome,
  type RuleStatus,
  type VatTreatment as EngineTreatment,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";

/** The contract cannot import the engine; its enums are copies. */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
  : false;
const treatmentsAgree: Same<EngineTreatment, VatTreatment> = true;
const statusesAgree: Same<RuleStatus, (typeof RuleStatusSchema.options)[
  number]> = true;

const outcomesAgree: Same<EmployeeExpenseOutcome,
  (typeof Decision17Outcome.options)[number]> = true;

describe("contract tax enums equal the engine's", () => {
  it("emirates, treatments and rule statuses", () => {
    expect(Emirate.options).toEqual([...EMIRATES]);
    expect(treatmentsAgree && statusesAgree && outcomesAgree).toBe(true);
    expect(EmployeeExpenseCase.options).toEqual(
      EMPLOYEE_EXPENSE_CASES.map((c) => c.case));
  });
});
