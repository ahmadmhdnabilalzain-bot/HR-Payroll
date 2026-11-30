/**
 * Exit settings and settlement signature audit keys (LEDGER 24cl, 24cd
 * item 7): days, a switch and words only. No name, note or amount.
 */
type Check = (v: unknown) => boolean;

const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const EXIT_POLICY_AUDIT_CHECKS: Record<string, Check> = {
  exitNoticeDays: (v) => Number.isSafeInteger(v),
  exitDivisor: (v) => Number.isSafeInteger(v),
  exitDeductOwed: (v) => typeof v === "boolean",
  exitNoticeCleared: (v) => typeof v === "boolean",
  sigOutcome: oneOf(["signed", "refused"]),
  sigMethod: oneOf(["paper", "typed"]),
};
