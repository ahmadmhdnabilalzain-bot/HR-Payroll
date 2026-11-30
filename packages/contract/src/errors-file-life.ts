/**
 * The pay file's life refusals (spec 10.1). A refusal names a rule and
 * at most a file and a time: never an account, a name or an amount.
 */
export const FILE_LIFE_ERROR_STATUS = {
  /** The run's file was issued already; the answer names that file. */
  FILE_ALREADY_ISSUED: 409,
  /**
   * A step is not due or not allowed now. `detail.rule` is one of
   * `not-issued`, `not-submitted`, `issuer-signed`, `results-recorded`,
   * `no-results`, `result-list-bad`, `statement-differs`,
   * `not-reconciled`, `not-ledger-paid`, `closer-issued`,
   * `returned-open`, `already-reconciled`, `already-closed`.
   */
  FILE_LIFE_RULE: 409,
} as const;
