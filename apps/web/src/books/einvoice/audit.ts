import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { BooksDraftEvent } from "../types";

/**
 * The audit line for a file read into a draft: who, which file, which
 * draft bill. Never an amount, a TRN or the file's contents.
 */
export function einvoiceAudit(e: BooksDraftEvent, make: Make, who: string)
  : AuditAddition | null {
  if (e.kind !== "einvoice-import") return null;
  const name = e.fileName.replace(/\s+/g, " ").slice(0, 80);
  return make("books.einvoice-import", "pay",
    { kind: "bill", id: e.billId, label: `Draft bill from ${name}` },
    `${who} read the file ${name} into a draft supplier bill with ` +
    `${e.findings} ${e.findings === 1 ? "check" : "checks"} to look at. ` +
    "Nothing is booked until a person checks and signs it off.");
}
