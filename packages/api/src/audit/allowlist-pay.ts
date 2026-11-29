/**
 * Pay computation audit keys (LEDGER 24av): counts, words and
 * thresholds only. Never an amount, a reference or a name.
 */
type Check = (v: unknown) => boolean;

const isInt = (v: unknown) => Number.isSafeInteger(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const PAY_AUDIT_CHECKS: Record<string, Check> = {
  heldPayees: isInt,
  deductionsTaken: isInt,
  timeInputs: oneOf(["none-recorded", "timesheets"]),
  consentOnFile: (v) => typeof v === "boolean",
  overtimeMinMinutes: isInt,
  overtimeRoundMinutes: isInt,
  overtimeRounding: oneOf(["down", "nearest", "up"]),
};
