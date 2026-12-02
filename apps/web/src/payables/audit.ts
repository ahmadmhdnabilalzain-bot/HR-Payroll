import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { PayablesAction } from "./state";
import { batchOf, billOf, supplierOf, world } from "./world";

/**
 * The audit line for each step in Payables: who did what to which
 * supplier, bill or batch. Never an amount, an IBAN or a TRN: it names
 * the supplier, the bill's own number and the batch's reference. An
 * undo is its own line (the trail is append only). Called with the
 * state from before the action, so a step on something that already
 * exists reads its name from the state, and a new one from the action.
 */
/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

export function payablesAudit(a: PayablesAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.payables);
  const { make, who } = c;
  const sup = (id: string): AuditAddition["subject"] => ({ kind: "supplier",
    id, label: supplierOf(w, id)?.name ?? "A supplier" });
  const bill = (id: string): AuditAddition["subject"] => {
    const b = billOf(w, id);
    const s = b === undefined ? undefined : supplierOf(w, b.supplierId);
    return { kind: "bill", id, label: b === undefined ? "A supplier bill"
      : `Bill ${b.number}${s === undefined ? "" : `, ${s.name}`}` };
  };
  const batch = (id: string): AuditAddition["subject"] => ({
    kind: "payment-batch", id, label: batchOf(w, id)?.ref ??
      "A payment batch" });
  const nameOfBill = (id: string): string => billOf(w, id)?.number ?? "";
  switch (a.type) {
    case "pay-supplier-add": return make("pay.supplier-added", "pay",
      { kind: "supplier", id: "new", label: a.fields.name },
      `${who} added the supplier ${a.fields.name}.` + (a.acct === null ? ""
        : " A payment account waits for a second person to sign it off."));
    case "pay-supplier-edit": return make("pay.supplier-edited", "pay",
      sup(a.id), `${who} changed the details of a supplier (not the payment ` +
      "account).");
    case "pay-acct-request": return make("pay.acct-change-requested", "pay",
      sup(a.supplierId), `${who} asked to change the payment account of ` +
      `${supplierOf(w, a.supplierId)?.name ?? "a supplier"}. A second ` +
      "person signs it off before any payment uses it.");
    case "pay-acct-decide": {
      const ch = w.changes.find((x) => x.id === a.id);
      return make(a.verdict === "sign-off" ? "pay.acct-change-signed-off"
        : "pay.acct-change-declined", "pay", sup(ch?.supplierId ?? ""),
      `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} a ` +
        "payment account for " + (supplierOf(w, ch?.supplierId ?? "")?.name ??
        "a supplier") + "." + (a.verdict === "decline" ? GIVEN : ""));
    }
    case "pay-acct-undo": {
      const ch = w.changes.find((x) => x.id === a.id);
      return make("pay.acct-change-decision-undone", "pay",
        sup(ch?.supplierId ?? ""), `${who} took back a decision on a ` +
        "payment account.");
    }
    case "pay-bill-save": return make(a.bill.id === ""
      ? "pay.bill-drafted" : "pay.bill-edited", "pay",
    a.bill.id === "" ? { kind: "bill", id: "new", label:
      `Bill ${a.bill.number}` } : bill(a.bill.id),
    `${who} ${a.bill.id === "" ? "started" : "changed"} a draft supplier ` +
      `bill ${a.bill.number}` + (a.bill.source === "reading"
      ? " from a document that was read" : "") + "; it is not booked.");
    case "pay-bill-submit": return make("pay.bill-sent", "pay", bill(a.id),
      `${who} sent bill ${nameOfBill(a.id)} for sign-off.` +
      (a.dupReason.trim() === "" ? "" : " It looked like a duplicate and " +
        "a reason was given."));
    case "pay-bill-takeback": return make("pay.bill-taken-back", "pay",
      bill(a.id), `${who} took back bill ${nameOfBill(a.id)} before ` +
      "it was decided.");
    case "pay-bill-decide": return make(a.verdict === "sign-off"
      ? "pay.bill-signed-off" : "pay.bill-declined", "pay", bill(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off and booked"
      : "declined"} bill ${nameOfBill(a.id)}.` +
      (a.verdict === "decline" ? GIVEN : ""));
    case "pay-bill-undo": return make("pay.bill-decision-undone", "pay",
      bill(a.id), `${who} took back the decision on bill ` +
      `${nameOfBill(a.id)}.`);
    case "pay-batch-create": return make("pay.batch-proposed", "pay",
      { kind: "payment-batch", id: "new", label: "A payment batch" },
      `${who} proposed a payment batch of ${a.billIds.length} ` +
      `bill${a.billIds.length === 1 ? "" : "s"}. Nothing is paid yet.`);
    case "pay-batch-decide": return make(a.verdict === "sign-off"
      ? "pay.batch-signed-off" : "pay.batch-declined", "pay", batch(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} ` +
      `payment batch ${batchOf(w, a.id)?.ref ?? ""}.` +
      (a.verdict === "decline" ? GIVEN : ""));
    case "pay-batch-undo": return make("pay.batch-decision-undone", "pay",
      batch(a.id), `${who} took back the decision on payment batch ` +
      `${batchOf(w, a.id)?.ref ?? ""}.`);
    case "pay-batch-paid": return make("pay.batch-paid", "pay", batch(a.id),
      `${who} marked payment batch ${batchOf(w, a.id)?.ref ?? ""} as paid.` +
      " This records that the payment was made; it moves no money.");
    case "pay-stmt-add": return make("pay.statement-line-added", "pay",
      { kind: "statement", id: "new", label: "Account statement line" },
      `${who} entered a account statement line dated ${a.date}.`);
  }
}
