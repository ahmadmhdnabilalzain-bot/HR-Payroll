import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { PosAction } from "./state";
import { productOf, saleOf, shiftOf, world } from "./world";

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

type Subject = AuditAddition["subject"];

/**
 * The audit line for each step at the till: who did what to which shift,
 * sale, product or sign-off. It names the document by its own number and
 * never holds an amount or a card detail (the demo terminal's reference
 * is the only trace of a card). Called with the state from before the
 * step; the kernel writes no line for a step the reducer refused.
 */
export function posAudit(a: PosAction, c: AuditCtx): AuditAddition | null {
  const w = world(c.s.pos);
  const { make, who } = c;
  const sale = (id: string): Subject => ({ kind: "pos-sale", id,
    label: saleOf(w, id)?.number ?? "A till sale" });
  const shift = (id: string): Subject => ({ kind: "pos-shift", id,
    label: shiftOf(w, id)?.number ?? "A till shift" });
  const sku = (id: string): string => productOf(w, id)?.sku ?? "a product";
  switch (a.type) {
    case "pos-product-add": return make("pos.product-added", "pay",
      { kind: "pos-product", id: "new", label: a.fields.sku },
      `${who} added the till product ${a.fields.sku}.`);
    case "pos-product-edit": return make("pos.product-edited", "pay",
      { kind: "pos-product", id: a.id, label: sku(a.id) },
      `${who} changed the till product ${sku(a.id)}` +
      `${a.fields.active ? "" : " and switched it off"}.`);
    case "pos-setup": return make("pos.setup-changed", "pay",
      { kind: "pos-setup", id: "setup", label: "Till setup" },
      `${who} changed the till setup: discount limits, payment ` +
      "methods or the receipt footer.");
    case "pos-shift-open": return make("pos.shift-opened", "pay",
      { kind: "pos-shift", id: "new", label: "A till shift" },
      `${who} opened a till shift with a counted cash float.`);
    case "pos-shift-close": return make("pos.shift-closed", "pay",
      shift(a.id), `${who} closed shift ${shiftOf(w, a.id)?.number ?? ""}` +
      " with a cash count; the shift is locked and posts once.");
    case "pos-sale": return make("pos.sale-completed", "pay",
      { kind: "pos-sale", id: "new", label: "A till sale" },
      `${who} completed a till sale of ${a.lines.length} line(s)` +
      `${a.salePct > 0 || a.lines.some((l) => l.linePct > 0)
        ? " with a discount and a reason" : ""}` +
      `${w.offline ? "; saved on this till, waiting to sync" : ""}.`);
    case "pos-void": return make("pos.sale-voided", "pay", sale(a.saleId),
      `${who} voided till sale ${saleOf(w, a.saleId)?.number ?? ""} ` +
      "with a reason.");
    case "pos-return": return make("pos.return-completed", "pay",
      sale(a.saleId), `${who} took back ${a.lines.reduce((n, l) =>
        n + l.qty, 0)} unit(s) from till sale ` +
      `${saleOf(w, a.saleId)?.number ?? ""} with a reason.`);
    case "pos-signoff-ask": return make("pos.discount-asked", "pay",
      { kind: "pos-signoff", id: "new", label: "A discount sign-off" },
      `${who} asked a manager to sign off a ${a.kind} discount of ` +
      `${a.pct}% on ${a.subject}.`);
    case "pos-signoff-decide": return make(a.verdict === "sign-off"
      ? "pos.discount-signed" : "pos.discount-declined", "pay",
    { kind: "pos-signoff", id: a.id, label: "A discount sign-off" },
    `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} a ` +
      "till discount." + (a.verdict === "decline" ? GIVEN : ""));
    case "pos-offline": return make("pos.offline-set", "pay",
      { kind: "pos-setup", id: "offline", label: "Till offline mode" },
      `${who} switched the till ${a.offline ? "to working offline"
        : "back online"} (demo).`);
    case "pos-sync": return make("pos.queue-synced", "pay",
      { kind: "pos-setup", id: "queue", label: "Till queue" },
      `${who} synced the sales saved on this till (demo; nothing was ` +
      "sent anywhere).");
  }
}
