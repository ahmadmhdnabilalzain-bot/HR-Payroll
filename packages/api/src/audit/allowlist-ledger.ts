/**
 * Finance audit keys (slice A0): codes and counts only. Never an
 * amount, a trade-register or tax number, or a name.
 */
type Check = (v: unknown) => boolean;

const isInt = (v: unknown) => Number.isSafeInteger(v);
const word = (re: RegExp): Check => (v) =>
  typeof v === "string" && re.test(v);

export const LEDGER_AUDIT_CHECKS: Record<string, Check> = {
  template: word(/^(bank|insurer|sme)$/),
  entityCode: word(/^[A-Z0-9-]{1,12}$/),
  entityMode: word(/^(sub-ledger|books)$/),
  accountCount: isInt,
  taxCodeCount: isInt,
  accountCode: word(/^[0-9]{4}$/),
  target: word(/^[a-z][a-z0-9-]{0,39}$/),
  // Slice A1a: the journal core.
  ledgerSeries: word(/^[A-Z]{1,4}$/),
  journalNumber: isInt,
  lineCount: isInt,
  journalOrigin: word(/^(system|manual)$/),
  checkedCount: isInt,
  integrityOk: (v) => typeof v === "boolean",
};
