import type { AuditAddition } from "../demo/audit-state";
import type { Make } from "../kernel/define";
import { closeAudit } from "./close/audit";
import { einvoiceAudit } from "./einvoice/audit";
import { integrityAudit } from "./integrity/audit";
import { payxAudit } from "./payx/audit";
import { recurringAudit } from "./recurring/audit";
import { statementsAudit } from "./statements/audit";
import type { BooksAction } from "./state";

/** The audit line for a step in the books: who did what, never an
 * amount (the trail is read by roles that may not see pay). */
export function booksAudit(a: BooksAction, make: Make, who: string)
  : AuditAddition | null {
  const e = a.event;
  const k: string = e.kind;
  const n = e as never;
  if (k.startsWith("close-")) return closeAudit(n, make, who);
  if (k.startsWith("einvoice-")) return einvoiceAudit(n, make, who);
  if (k.startsWith("integrity-")) return integrityAudit(n, make, who);
  if (k.startsWith("payx-")) return payxAudit(n, make, who);
  if (k.startsWith("recurring-")) return recurringAudit(n, make, who);
  if (k.startsWith("statements-")) return statementsAudit(n, make, who);
  return null;
}
