/** Messages for Plan 11's error codes (owner view, gate, evidence). */
export const ownerErrors = {
  FINDING_NOT_FOUND: "This check result has changed. Reload the checks.",
  GATE_NOT_CLEAR: "The pre-pay checks are not clear. Fix the errors and " +
    "review the open items first.",
  FINDING_NOT_ACKNOWLEDGEABLE: "This item cannot be marked as reviewed. " +
    "Fix it instead.",
  RUN_VOID: "This pay run was voided.",
  REPLAY_CHANGE_INVALID: "That rule or value cannot be tried here. " +
    "Check the rule name and the kind of value.",
  EMPLOYEE_NOT_IN_RUN: "Some chosen employees are not in this pay run.",
  FILING_AMOUNT_NOT_ALLOWED: "An amount due can be entered for GPSSA " +
    "payments only.",
  KEY_NOT_FOUND: "That verification key does not exist.",
  KEY_ALREADY_REVOKED: "That verification key is already revoked.",
  PAYSLIP_NOT_APPROVED: "A PDF is available once the pay run is " +
    "approved.",
  RUN_IS_CORRECTION: "This is a correction run. It is approved through " +
    "the approvals inbox.",
  CORRECTION_OPEN: "This pay run already has a correction waiting for " +
    "approval.",
  CORRECTION_NO_CHANGE: "Nothing would change for some employees. " +
    "Remove them or change their amounts.",
  CHAIN_LOCKED: "This approval chain is fixed and cannot be changed.",
  DEFINITION_ARCHIVED: "This report is archived. Restore it first.",
  REPORT_COLUMN_UNKNOWN: "The report asks for a column that does not " +
    "exist.",
  REPORT_RANGE_TOO_LONG: "A report can cover at most 24 months.",
  REPORT_TOO_LARGE: "The report has too many rows. Narrow the filters.",
  REPORT_TOO_LARGE_FOR_PDF: "The report is too long for a PDF. Export " +
    "it as CSV.",
  EVIDENCE_ALREADY_SUPERSEDED: "That item was already replaced by a " +
    "newer one.",
  ITEM_NOT_MANUAL: "This item is checked automatically and cannot be " +
    "confirmed by hand.",
  EVIDENCE_CATEGORY_MISMATCH: "A replacement must be of the same kind " +
    "as the item it replaces.",
  PACK_RANGE_TOO_LONG: "An inspection pack can cover at most 366 days.",
  PACK_TOO_LARGE: "The pack would be too large. Choose a shorter range " +
    "or fewer parts.",
};
