import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { BooksDraftEvent } from "../types";

const SUBJECT = (label: string): AuditAddition["subject"] =>
  ({ kind: "ledger", id: "integrity", label });

/**
 * The audit line for the integrity check: who ran it or changed its
 * schedule, and whether it passed. Never an amount or a journal.
 */
export function integrityAudit(e: BooksDraftEvent, make: Make,
  who: string): AuditAddition | null {
  switch (e.kind) {
    case "integrity-run": return make("pay.books-integrity-run", "pay",
      SUBJECT("Books integrity check"), `${who} ran the books integrity ` +
        `check for ${e.period}: ${e.ok ? "no problem found"
          : `${e.findings} finding${e.findings === 1 ? "" : "s"}`}.`);
    case "integrity-schedule": return make(
      "pay.books-integrity-schedule", "pay",
      SUBJECT("Books integrity schedule"), `${who} set the books ` +
        `integrity check to ${e.frequency === "off" ? "off"
          : e.frequency}.`);
    default: return null;
  }
}
