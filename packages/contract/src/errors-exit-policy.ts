/**
 * Exit codes of the signed-document rule, merged into ERROR_STATUS.
 * SETTLEMENT_NOT_SIGNED: the residence visa cancellation (and the close
 * that follows it) waits until the leaver's settlement document is
 * signed on the current settlement (LEDGER 24cd item 7).
 * SIGNATURE_NOT_ALLOWED: this person may not record that kind of entry.
 */
export const EXIT_POLICY_ERROR_STATUS = {
  SETTLEMENT_NOT_SIGNED: 409,
  SIGNATURE_NOT_ALLOWED: 403,
} as const;
