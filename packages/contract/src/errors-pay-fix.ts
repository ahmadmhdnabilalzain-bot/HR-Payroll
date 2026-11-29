/**
 * Pay-run account detail refusals (LEDGER 24ac). A refusal names a rule
 * and a count at most: never an account, a name or an amount.
 */
export const PAY_FIX_ERROR_STATUS = {
  /** Sign-off refused: some payees have an account that fails a check. */
  PAYEE_IBAN_INVALID: 422,
  /** Nothing to correct: no payee is blocked with a usable new detail. */
  CORRECTION_NOTHING_TO_FIX: 422,
  /** A usable file already exists for the run. */
  CORRECTION_FILE_ISSUED: 409,
  /** One correction waits for a second person already. */
  CORRECTION_PENDING: 409,
  /** The stored details changed since the correction was asked for. */
  CORRECTION_INPUTS_CHANGED: 409,
  /** The correction was decided already. */
  CORRECTION_NOT_OPEN: 409,
  /**
   * The run signs off through its configured chain (LEDGER 24bg): the
   * single approve route is refused for it.
   */
  CHAIN_SIGN_OFF_REQUIRED: 409,
  /** A later file replaced this one; only the current file is given out. */
  FILE_SUPERSEDED: 409,
} as const;
