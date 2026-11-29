/**
 * The order the shared lists had before modules registered themselves.
 * Order is behaviour here (panel order, the inbox's tie-breaking, the
 * leak scan), so the registry keeps these first, in this order. A new
 * module is not listed: it sorts after them by id, and never edits this
 * file. Frozen: tests/unit/kernel-registry.test.ts holds the proof.
 */

/** `nav/areas/index.ts` ALL_AREAS, one entry per file (the six last
 * ones arrived with the intelligence and document-reading merge).
 * "pay-commission" is the sales commission area, split out of
 * "pay-variable" so a module flag can hide it; it sits where the area
 * sat, so the order is the same. */
export const AREA_GROUPS: readonly string[] = ["core", "people-team",
  "people-org", "people-moves", "people-papers", "people-talent",
  "people-safety", "operations", "time", "pay", "payroll-extras",
  "pay-variable", "pay-commission", "reports", "ask", "cost",
  "setup-rules", "setup-access", "setup-structure", "privacy",
  "sweep-pay", "home-me", "requests", "exit-files", "planning",
  "sweep-people", "erp", "verify", "esign",
  "policies", "messages", "rule-change", "sandbox", "audit-room",
  "time-finish", "checks", "hiring", "asks", "expiry", "recon", "it",
  "pro", "appraisals", "shifts", "docs", "fleet", "recruiting", "okr",
  "clock", "docread", "intel-workforce", "intel", "intel-people",
  "intel-ops", "intel-pay"];

/** `demo/route.ts` SECTIONS. */
export const SECTIONS: readonly string[] = ["home", "pay-run", "people",
  "time-off", "reports", "setup", "s", "me", "item", "messages", "it",
  "pro", "doc", "fleet", "okr", "intel", "intel-pay", "docread"];

/** `item/href.ts` ITEM_TYPES. */
export const ITEM_KINDS: readonly string[] = ["pay-issue", "decision",
  "expiry", "request", "letter", "task", "notification", "gov-letter",
  "anomaly", "hiring-request", "leave", "expense", "overtime", "document",
  "shift-gap", "shift-warning", "shift-claim", "shift-swap", "vehicle",
  "fine", "fleet-reminder", "rec-requisition", "rec-candidate",
  "rec-interview", "rec-offer", "rec-reminder", "okr", "clock-alert", "gov"];

/** The inbox's note providers (`home/inbox/model.ts`), in call order. */
export const NOTES_MAIN: readonly string[] = ["hiring", "asks", "it",
  "shifts", "tasks-assigned", "tasks-swap", "appraisal", "fleet",
  "recruiting", "okr"];

/** The inbox's task providers, in call order. */
export const TASKS_MAIN: readonly string[] = ["hiring", "asks",
  "recruiting"];
