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
  ledgerPeriod: word(/^[0-9]{4}-[0-9]{2}$/),
  ledgerStatus: word(/^(open|soft-closed|closed)$/),
  exceptionKind: word(/^(reopen|post)$/),
  grantName: word(/^[a-z][a-z-]{1,19}$/),
  integrityOk: (v) => typeof v === "boolean",
  // Slice A1b: the posting stream and the daily head anchor.
  postedCount: isInt,
  exceptionCount: isInt,
  ledgerHeadSeq: isInt,
  ledgerHeadHash: word(/^[0-9a-f]{64}$/),
  ledgerAnchorDate: word(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/),
  // Slice B: payables. Kinds, counts and the file hash; never a name,
  // a number, a TRN, an amount or document text.
  billKind: word(/^(bill|credit-note)$/),
  readSource: word(/^(manual|reading|xml|text-layer|ocr)$/),
  fileSha256: word(/^[0-9a-f]{64}$/),
  findingCount: isInt,
  itemCount: isInt,
  // Expense claims in the ledger: a group code and the account codes.
  expenseGroup: word(/^[a-z][a-z0-9-]{0,31}$/),
  fromAccountCode: word(/^([0-9]{4}|none)$/),
  toAccountCode: word(/^([0-9]{4}|none)$/),
  // Payables gaps: a field mark, and the e-invoicing scope word.
  reviewField: word(/^[a-zA-Z]{2,12}$/),
  reviewOutcome: word(/^(confirmed|needs-fix)$/),
  einvoiceScope: word(/^(unset|in|out)$/),
};
