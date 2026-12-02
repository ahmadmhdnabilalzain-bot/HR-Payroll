import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { SalesAction } from "./state";
import {
  customerOf,
  invoiceOf,
  quoteOf,
  receiptOf,
  receiptTotal,
  world,
} from "./world";

type Subject = AuditAddition["subject"];

/**
 * The audit line for each step in Sales: who did what to which
 * customer, quote, invoice or receipt. Never an amount or a TRN: it
 * names the customer and the document's own number. Called with the
 * state from before the step (the kernel writes no line for a step the
 * reducer refused), so a new number is read as the next one to give.
 */
export function salesAudit(a: SalesAction, c: AuditCtx)
  : AuditAddition | null {
  const p = c.s.sales;
  const w = world(p);
  const { make, who } = c;
  const cust = (id: string): Subject => ({ kind: "customer", id,
    label: customerOf(w, id)?.name ?? "A customer" });
  const invName = (id: string): string => {
    const i = invoiceOf(w, id);
    if (i === undefined) return "a sales invoice";
    const n = i.number === "" ? "a draft sales invoice" : i.number;
    return `${n} for ${customerOf(w, i.customerId)?.name ?? "a customer"}`;
  };
  const inv = (id: string): Subject => ({ kind: "sales-invoice", id,
    label: invName(id) });
  const quote = (id: string): Subject => ({ kind: "quote", id,
    label: quoteOf(w, id)?.number ?? "A quote" });
  const qn = (id: string): string => quoteOf(w, id)?.number ?? "a quote";
  switch (a.type) {
    case "sal-customer-add": return make("sales.customer-added", "pay",
      { kind: "customer", id: "new", label: a.fields.name },
      `${who} added the customer ${a.fields.name}.`);
    case "sal-customer-edit": return make("sales.customer-edited", "pay",
      cust(a.id), `${who} changed the details of a customer.`);
    case "sal-quote-save": return make(a.doc.id === "" ? "sales.quote-drafted"
      : "sales.quote-edited", "pay", a.doc.id === "" ? { kind: "quote",
      id: "new", label: "A new quote" } : quote(a.doc.id),
    `${who} ${a.doc.id === "" ? "started" : "changed"} a draft quote for ` +
      `${customerOf(w, a.doc.customerId)?.name ?? "a customer"}.`);
    case "sal-quote-send": return make("sales.quote-sent", "pay",
      quote(a.id), `${who} marked quote ${qn(a.id)} as sent.`);
    case "sal-quote-decide": return make(a.verdict === "accept"
      ? "sales.quote-accepted" : "sales.quote-declined", "pay", quote(a.id),
    `${who} recorded that the customer ${a.verdict === "accept"
      ? "accepted" : "declined"} quote ${qn(a.id)}.`);
    case "sal-quote-convert": return make("sales.quote-converted", "pay",
      quote(a.id), `${who} turned quote ${qn(a.id)} into a draft sales ` +
      "invoice.");
    case "sal-inv-save": return make(a.doc.id === "" ? "sales.invoice-drafted"
      : "sales.invoice-edited", "pay", a.doc.id === "" ? { kind:
      "sales-invoice", id: "new", label: "A new sales invoice" }
      : inv(a.doc.id), `${who} ${a.doc.id === "" ? "started" : "changed"} ` +
      "a draft sales invoice; it has no number until it is issued.");
    case "sal-inv-submit": return make("sales.invoice-sent", "pay",
      inv(a.id), `${who} sent ${invName(a.id)} for sign-off.` +
      (a.dupReason.trim() === "" ? "" : " It looked like a duplicate and " +
        "a reason was given."));
    case "sal-inv-takeback": return make("sales.invoice-taken-back", "pay",
      inv(a.id), `${who} took back ${invName(a.id)} before it was decided.`);
    case "sal-inv-decide": return make(a.verdict === "sign-off"
      ? "sales.invoice-issued" : "sales.invoice-returned", "pay", inv(a.id),
    a.verdict === "sign-off" ? `${who} signed off and issued ` +
      `${invName(a.id)}; it is booked.` : `${who} sent ${invName(a.id)} ` +
      "back to draft with a reason.");
    case "sal-inv-undo": return make("sales.invoice-issue-undone", "pay",
      inv(a.id), `${who} took back the issue of ${invName(a.id)}.`);
    case "sal-inv-void": return invoiceOf(w, a.id)?.state === "issued"
      ? make("sales.credit-note-raised", "pay", inv(a.id), `${who} raised ` +
        `a credit note on ${invName(a.id)} with a reason; a second person ` +
        "signs it off.")
      : make("sales.invoice-voided", "pay", inv(a.id),
        `${who} voided ${invName(a.id)} with a reason.`);
    case "sal-cn-decide": return make(a.verdict === "sign-off"
      ? "sales.credit-note-signed-off" : "sales.credit-note-declined", "pay",
      inv(a.id), a.verdict === "sign-off" ? `${who} signed off the credit ` +
        `note on ${invName(a.id)}; it is posted.` : `${who} declined the ` +
        `credit note on ${invName(a.id)} with a reason.`);
    case "sal-void-undo": return p.voids[a.id]?.state === "done"
      ? make("sales.invoice-void-undone", "pay", inv(a.id),
        `${who} took back the void of ${invName(a.id)}.`)
      : make("sales.credit-note-undone", "pay", inv(a.id),
        `${who} took back the credit note request on ${invName(a.id)}.`);
    case "sal-rcpt-add": return make("sales.receipt-recorded", "pay",
      { kind: "receipt", id: "new", label: "A receipt" },
      `${who} recorded a receipt against ${a.allocs.filter((x) =>
        x.amount !== 0).length} invoice(s), dated ${a.date}.`);
    case "sal-rcpt-undo": {
      // A receipt that posted is reversed; one that held nothing is removed.
      const r = receiptOf(w, a.id);
      const ref = r?.ref ?? "";
      const subject: Subject = { kind: "receipt", id: a.id,
        label: ref === "" ? "A receipt" : ref };
      return r !== undefined && receiptTotal(r) > 0
        ? make("sales.receipt-reversed", "pay", subject, `${who} reversed ` +
          `receipt ${ref}; its reversing journal is dated ${a.date}.`)
        : make("sales.receipt-undone", "pay", subject,
          `${who} took back receipt ${ref}.`);
    }
    case "sal-stmt-add": return make("sales.statement-line-added", "pay",
      { kind: "statement", id: "new", label: "Account statement line" },
      `${who} entered a credit line from the account statement dated ` +
      `${a.date}.`);
  }
}
