/**
 * Payment channel refusals (LEDGER 24cb). A refusal names a rule, the
 * channel and a time at most: never an account, a name or an amount.
 */
export const PAYMENT_ERROR_STATUS = {
  /** The run has no issued file that is usable (no errors) to send. */
  PAYMENT_NO_FILE: 409,
  /** The run's file was sent already; the answer names the first send. */
  PAYMENT_ALREADY_SENT: 409,
  /** The file's count or total differs from the run it was made for. */
  PAYMENT_FILE_MISMATCH: 409,
  /** The run has not been sent yet (a status read before a send). */
  PAYMENT_NOT_SENT: 404,
} as const;
