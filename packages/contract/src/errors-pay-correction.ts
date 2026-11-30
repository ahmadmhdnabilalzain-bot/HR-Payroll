/**
 * Pay correction refusals (LEDGER 24ac pattern, spec section 7a). A
 * refusal names a rule, never a name or an amount. The shared codes
 * RUN_NOT_APPROVED, SOD_VIOLATION, CORRECTION_FILE_ISSUED and FORBIDDEN
 * also apply.
 */
export const PAY_CORRECTION_ERROR_STATUS = {
  /** The correction was decided or voided already. */
  PAY_CORRECTION_NOT_DRAFT: 409,
  /** A line names a person who has no payslip in the run. */
  PAY_CORRECTION_PERSON_NOT_IN_RUN: 422,
} as const;
