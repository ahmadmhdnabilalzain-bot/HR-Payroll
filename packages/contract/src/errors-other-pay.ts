/**
 * Other payment refusals (LEDGER 24ba). A refusal names a rule, never
 * an amount, a name or a reference.
 */
export const OTHER_PAY_ERROR_STATUS = {
  /** Only a draft is signed, declined or voided. */
  OTHER_PAY_NOT_DRAFT: 409,
  /** The payment is not signed off (it cannot be recorded as paid). */
  OTHER_PAY_NOT_SIGNED_OFF: 409,
  /** A payment record exists already; there is one per payment. */
  OTHER_PAY_ALREADY_PAID: 409,
  /** A statement line is matched once, to a paid payment. */
  OTHER_PAY_NOT_PAID: 409,
  OTHER_PAY_ALREADY_MATCHED: 409,
  /** A rectification names a pay run that is approved. */
  OTHER_PAY_RUN_NOT_APPROVED: 409,
  /** A returned line needs the run's issued salary file. */
  OTHER_PAY_RUN_NOT_ISSUED: 409,
  /** A live rectification exists for that returned line. */
  OTHER_PAY_LINE_TAKEN: 409,
  /** The returned line is paid for its own amount. */
  OTHER_PAY_LINE_AMOUNT: 422,
  /** The statement line is not this payment (a word names why). */
  OTHER_PAY_STATEMENT_MISMATCH: 422,
  OTHER_PAY_RATE_INVALID: 422,
} as const;
