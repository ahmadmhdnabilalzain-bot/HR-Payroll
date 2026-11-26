/**
 * Plan 12 audit keys: ids, counts, dates and codes only. Never an
 * amount, VAT, TRN, counterparty name, profit, revenue, invoice line
 * or attestation (those are refused by `vatAudit` as well).
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isInt = (v: unknown) => Number.isSafeInteger(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const TAX_AUDIT_CHECKS: Record<string, Check> = {
  periodStart: (v) => typeof v === "string" && DATE_RE.test(v),
  vatDocumentId: (v) => typeof v === "string" && UUID_RE.test(v),
  outcome: oneOf(["conditions-met", "condition-not-met", "not-assessed"]),
  created: isInt,
  existing: isInt,
  skipped: isInt,
  flagged: isInt,
  documentCount: isInt,
  revision: isInt,
  received: isInt,
  duplicates: isInt,
  unreadable: isInt,
  format: oneOf(["json", "csv"]),
  duplicateConfirmed: (v) => v === true,
  /** Which export (named apart from Plan 8's `kind`). */
  exportOf: oneOf(["return", "documents"]),
  /** Sync problem codes (re-review N5). */
  syncProblems: (v) => Array.isArray(v) && v.every(oneOf(
    ["PROVIDER_RESPONSE_INVALID", "SYNC_STALLED",
      "PROVIDER_STATUS_INVALID"])),
};
