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
  /** The run has people nobody could compute: void it and make it again. */
  RUN_PEOPLE_NOT_COMPUTED: 409,
  /** Absence days nobody has decided: decide, then make the run again. */
  RUN_ABSENCE_UNDECIDED: 409,
  /** Pay posts to one active ledger entity; the company has several. */
  LEDGER_ENTITY_REQUIRED: 409,
  /** People with no payment account are unresolved and the policy holds. */
  FILE_HELD_PAYEES: 409,
  /** The file (or its replacement) needs a person other than the maker. */
  FILE_SECOND_PERSON_REQUIRED: 403,
  /** A month after the current one cannot be paid yet. */
  RUN_PERIOD_FUTURE: 422,
  /** A month before the latest signed-off one needs the explicit flag. */
  RUN_PERIOD_OUT_OF_ORDER: 409,
} as const;
