/**
 * Payment channel audit keys (LEDGER 24cb): words, counts, a file
 * hash and the file's own name. Never a reference (it can be a long
 * digit string), a display name, a reason text, an amount, an account
 * or a secret name.
 */
type Check = (v: unknown) => boolean;

const isInt = (v: unknown) => Number.isSafeInteger(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const PAYMENT_AUDIT_CHECKS: Record<string, Check> = {
  payChannel: oneOf(["file-download", "email-to-branch", "sandbox",
    "host-to-host"]),
  payState: oneOf(["recorded", "queued", "accepted"]),
  paySimulated: (v) => typeof v === "boolean",
  fileHash: (v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v),
  paidCount: isInt,
  rejectedCount: isInt,
  pendingCount: isInt,
  rejectLineCount: isInt,
  payFundsShort: (v) => typeof v === "boolean",
  payFunds: oneOf(["unknown", "confirmed", "insufficient"]),
};
