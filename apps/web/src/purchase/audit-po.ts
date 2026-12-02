import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import { supplierOf, world } from "../payables/world";
import { numberOf } from "./helpers";
import type { PoAction } from "./reduce-po";

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

const ROLE: Record<string, string> = { "department-head":
  "department head", "finance-officer": "finance officer",
gm: "General manager" };

/**
 * The audit line of each order and settings step: who did what to
 * which order ("PO-0001 v2, Desert Rose Stationery Trading"). Names
 * and numbers only, never an amount, a price or a tolerance figure.
 * Called with the state from before the action. An undo is its own
 * line (the trail is append only).
 */
export function poAudit(a: PoAction, c: AuditCtx): AuditAddition | null {
  const { make, who } = c;
  const p = c.s.purchase;
  const pay = (c.s as { payables?: Parameters<typeof world>[0] }).payables;
  const w = pay === undefined ? null : world(pay);
  const supName = (id: string): string => (w === null ? undefined
    : supplierOf(w, id))?.name ?? "a supplier";
  const label = (id: string, bump = 0): string => {
    const o = p.orders.find((x) => x.id === id);
    return o === undefined ? "A purchase order"
      : `${o.number} v${o.version + bump}, ${supName(o.supplierId)}`;
  };
  const order = (id: string, bump = 0): AuditAddition["subject"] =>
    ({ kind: "purchase-order", id, label: label(id, bump) });
  const settings: AuditAddition["subject"] = { kind: "purchase-settings",
    id: "purchase", label: "Purchase settings" };
  switch (a.type) {
    case "pur-po-save": {
      if (a.order.id !== "") {
        return make("purchase.order-edited", "pay", order(a.order.id),
          `${who} changed the draft purchase order ${label(a.order.id)}.`);
      }
      const n = numberOf("PO", p.next.order);
      const from = a.order.rfqId !== null ? " from a supplier quote"
        : a.order.reqId !== null ? " from a requisition" : "";
      return make("purchase.order-drafted", "pay", { kind:
        "purchase-order", id: `po-${p.next.order}`, label:
        `${n} v1, ${supName(a.order.supplierId)}` },
      `${who} started purchase order ${n} v1 for ` +
        `${supName(a.order.supplierId)}${from}. Nothing is sent.`);
    }
    case "pur-po-delete": return make("purchase.order-deleted", "pay",
      order(a.id), `${who} deleted the draft purchase order ` +
      `${label(a.id)}.`);
    case "pur-po-submit": return make("purchase.order-sent-for-sign-off",
      "pay", order(a.id), `${who} sent purchase order ${label(a.id)} ` +
      "for sign-off.");
    case "pur-po-takeback": return make("purchase.order-taken-back",
      "pay", order(a.id), `${who} took back purchase order ` +
      `${label(a.id)} before anyone signed it.`);
    case "pur-po-decide": {
      const o = p.orders.find((x) => x.id === a.id);
      const step = o?.route[o.signs.length] ?? "";
      return make(a.verdict === "sign-off" ? "purchase.order-signed-off"
        : "purchase.order-declined", "pay", order(a.id),
      `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} ` +
        `purchase order ${label(a.id)} as ${ROLE[step] ?? "signer"}.` +
        (a.verdict === "decline" ? GIVEN : ""));
    }
    case "pur-po-undo": return make("purchase.order-decision-undone",
      "pay", order(a.id), `${who} took back a decision on purchase ` +
      `order ${label(a.id)}.`);
    case "pur-po-send": return make("purchase.order-sent", "pay",
      order(a.id), `${who} marked purchase order ${label(a.id)} as ` +
      "sent to the supplier. No message is sent from here.");
    case "pur-po-unsend": return make("purchase.order-unsent", "pay",
      order(a.id), `${who} took back the sending of purchase order ` +
      `${label(a.id)}.`);
    case "pur-po-revise": return make("purchase.order-revised", "pay",
      order(a.id, 1), `${who} revised purchase order ${label(a.id)}; ` +
      `version ${(p.orders.find((x) => x.id === a.id)?.version ?? 0) + 1}` +
      " is a draft and a reason was given.");
    case "pur-po-close": return make("purchase.order-closed", "pay",
      order(a.id), `${who} closed purchase order ${label(a.id)} with a ` +
      "reason.");
    case "pur-po-reopen": return make("purchase.order-reopened", "pay",
      order(a.id), `${who} reopened purchase order ${label(a.id)}.`);
    case "pur-po-cancel": return make("purchase.order-cancelled", "pay",
      order(a.id), `${who} cancelled purchase order ${label(a.id)} with ` +
      "a reason.");
    case "pur-set-tolerances": return make(
      "purchase.tolerances-changed", "setup", settings,
      `${who} changed the bill matching tolerances and the over-receipt ` +
      "limit.");
    case "pur-set-routes": return make("purchase.routes-changed", "setup",
      settings, `${who} changed the sign-off routes (${a.routes.length} ` +
      `rule${a.routes.length === 1 ? "" : "s"}).`);
    case "pur-set-reset": return make("purchase.settings-reset", "setup",
      settings, `${who} put the purchase settings back to the starting ` +
      "rules.");
  }
}
