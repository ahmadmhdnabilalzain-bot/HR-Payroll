import { LEDGER_EXPENSE_EXAMPLES } from "./examples-ledger-expense";
import { LEDGER_REPORT_EXAMPLES } from "./examples-ledger-reports";

const ID = "7b1e0f84-0000-4000-8000-000000000a01";
const ENT = "7b1e0f84-0000-4000-8000-000000000a02";
const HASH = "a".repeat(64);
const AT = "2026-10-31T08:00:00.000Z";

const journal = {
  id: ID, entityId: ENT, series: "PR", number: 1,
  postingDate: "2026-10-31", originalPeriod: null, origin: "system",
  ruleId: "pay-run", ruleVersion: 1, reversesId: null, masked: false,
  totalDebit: "938680.94", lineCount: 2, hash: HASH,
  lines: [
    { lineNo: 1, accountCode: "5010", accountClass: "pay-confidential",
      debit: "938680.94", credit: "0.00", departmentId: null },
    { lineNo: 2, accountCode: "2110", accountClass: "pay-confidential",
      debit: "0.00", credit: "938680.94", departmentId: null }],
};

/** One valid example per slice A1b response schema (and slice D's). */
export const LEDGER_EXAMPLES: Record<string, unknown> = {
  ...LEDGER_REPORT_EXAMPLES,
  ...LEDGER_EXPENSE_EXAMPLES,
  JournalRead: journal,
  JournalReadList: { items: [journal], truncated: false, next: null },
  JournalDraftView: { id: ID, entityId: ENT, status: "prepared",
    approvalId: ID, journalId: null },
  PostedJournalResult: { id: ID, series: "GJ", number: 1,
    postingDate: "2026-10-31", hash: HASH },
  PeriodReadList: { items: [{ period: "2026-09", status: "closed" }] },
  CloseRequestView: { id: ID, period: "2026-09", target: "soft-closed",
    status: "requested", approvalId: ID },
  IntegrityReport: { ok: true, checked: 1, firstBadSeq: null,
    clockDriftCount: 0 },
  AnchorResult: { anchored: true, date: "2026-10-31", chainSeq: 1,
    headHash: HASH },
  PostingRunResult: { posted: 1, reposted: 0, exceptions: [] },
  PostingExceptionList: { items: [{ id: ID, eventId: ID,
    code: "ACCOUNT_NOT_OPEN", detail: "5020", status: "open",
    createdAt: AT }], truncated: false, next: null },
  PostingWorkerView: { userId: ID },
  RepostResult: { revision: 2, eventId: ID },
  RuleVersionList: { items: [{ ruleId: "pay-run", version: 1,
    event: "pay-run", series: "PR", effectiveFrom: "2000-01-01",
    status: "active", builtin: true, lines: [{ account: "5010",
      side: "debit", term: "earnings.basic", dimension: "department" }] }] },
};
