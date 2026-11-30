/**
 * Other payment audit keys (LEDGER 24ba): words, ids, counts and a
 * currency code. Never an amount, a rate, a reason text, a reference
 * or a name.
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const OTHER_PAY_AUDIT_CHECKS: Record<string, Check> = {
  otherType: oneOf(["bonus", "commission", "settlement", "reimbursement",
    "rectification"]),
  rectKind: oneOf(["rejected-line", "pay-error"]),
  returnedLine: (v) => Number.isSafeInteger(v),
  linkedRunId: (v) => typeof v === "string" && UUID_RE.test(v),
  foreignCurrency: (v) => typeof v === "string" && /^[A-Z]{3}$/.test(v),
  statementMatched: (v) => typeof v === "boolean",
  notAPayroll: (v) => v === true,
};
