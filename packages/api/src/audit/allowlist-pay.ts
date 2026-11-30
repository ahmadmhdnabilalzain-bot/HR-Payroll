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
  // The sign-off chain (LEDGER 24bg): who signed which step, by word.
  chainVersion: isInt,
  chainSteps: isInt,
  payGroup: (v) => typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v),
  signStep: isInt,
  signOf: isInt,
  signWho: oneOf(["hr", "finance", "owner"]),
  chainWho: (v) => Array.isArray(v) && v.length >= 2 && v.length <= 5 &&
    v.every(oneOf(["hr", "finance", "owner"])),
  consentOnFile: (v) => typeof v === "boolean",
  // Run attention items and file gates (LEDGER 24bo): counts and words.
  posted: (v) => typeof v === "boolean",
  oneOffs: isInt,
  uncomputed: isInt,
  undecidedDays: isInt,
  heldLeftOut: isInt,
  heldPolicy: oneOf(["hold", "manual", "pay-next-month"]),
  absenceDecision: oneOf(["justified-leave", "unpaid-leave", "unjustified"]),
  sharedAccounts: isInt,
  earlierPeriod: (v) => v === true,
  secondPerson: (v) => typeof v === "boolean",
  overtimeMinMinutes: isInt,
  overtimeRoundMinutes: isInt,
  overtimeRounding: oneOf(["down", "nearest", "up"]),
};
