import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { BooksDraftEvent } from "../types";

const SUBJECT = (id: string, label: string): AuditAddition["subject"] =>
  ({ kind: "books", id, label });

/**
 * The audit line for a supplier-extras step: who did what to which bill,
 * credit note or file. Never an amount or a rate (the trail is read by
 * roles that may not see pay). `e.by` is the person's id; `who` is the
 * name the trail shows.
 */
export function payxAudit(e: BooksDraftEvent, make: Make, who: string)
  : AuditAddition | null {
  const line = (action: string, id: string, label: string, text: string)
    : AuditAddition => make(`books.payx-${action}`, "pay",
    SUBJECT(id, label), `${who} ${text}`);
  switch (e.kind) {
    case "payx-fx-bill":
      return line("fx-bill-entered", e.id, `Foreign bill ${e.number}`,
        `entered a ${e.currency} supplier bill with a typed rate and its ` +
        "source; it waits for a second person to sign it off.");
    case "payx-fx-decide":
      return line(e.verdict === "sign" ? "fx-bill-signed"
        : "fx-bill-declined", e.id, "Foreign bill",
      e.verdict === "sign" ? "signed off a foreign-currency bill and its " +
        "journal posted." : "declined a foreign-currency bill; nothing " +
        "was posted.");
    case "payx-fx-pay":
      return line("fx-paid", e.id, "Foreign bill payment",
        "recorded a payment on a foreign-currency bill at a typed rate; " +
        "the exchange difference posted.");
    case "payx-credit":
      return line("credit-entered", e.id, `Credit note ${e.number}`,
        "entered a credit note against a supplier bill; it waits for a " +
        "second person to sign it off.");
    case "payx-credit-decide":
      return line(e.verdict === "sign" ? "credit-signed"
        : "credit-declined", e.id, "Credit note",
      e.verdict === "sign" ? "signed off a credit note and its journal " +
        "posted." : "declined a credit note; nothing was posted.");
    case "payx-file":
      return line("file-made", e.batchRef, `Payment file ${e.batchRef}`,
        "made a payment file for a signed-off batch, a proposal to take " +
        `to the company's bank (layout ${e.layout}).`);
    default:
      return null;
  }
}
