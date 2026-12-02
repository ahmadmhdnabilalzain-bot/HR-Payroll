import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import { world } from "../payables/world";
import { numberOf } from "./helpers";
import type { ReqAction } from "./reduce-req";

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

/**
 * The audit line of each requisition and quote step: who did what to
 * which requisition (REQ-0001), request for quotes (RFQ-0001) or
 * supplier. Names and numbers only, never an amount or a price. Called
 * with the state from before the action, so a new record's number is
 * the counter's next one. A take-back is its own line.
 */
export function reqAudit(a: ReqAction, c: AuditCtx):
  AuditAddition | null {
  const p = c.s.purchase;
  const { make, who } = c;
  const supName = (id: string): string => world(c.s.payables).suppliers
    .find((x) => x.id === id)?.name ?? "a supplier";
  const req = (id: string): AuditAddition["subject"] => ({
    kind: "requisition", id, label: p.requisitions.find((x) =>
      x.id === id)?.number ?? "A requisition" });
  const rfq = (id: string): AuditAddition["subject"] => ({
    kind: "rfq", id, label: p.rfqs.find((x) => x.id === id)?.number ??
      "A request for quotes" });
  const n = (sub: AuditAddition["subject"]): string => sub.label;
  switch (a.type) {
    case "pur-req-save": {
      const sub = a.req.id === "" ? { kind: "requisition", id: "new",
        label: numberOf("REQ", p.next.req) } : req(a.req.id);
      return make(a.req.id === "" ? "purchase.req-drafted"
        : "purchase.req-edited", "pay", sub, `${who} ${a.req.id === ""
        ? "started" : "changed"} the draft requisition ${n(sub)}; ` +
        "nothing is ordered.");
    }
    case "pur-req-delete": return make("purchase.req-deleted", "pay",
      req(a.id), `${who} deleted the draft requisition ` +
      `${n(req(a.id))}.`);
    case "pur-req-submit": return make("purchase.req-sent", "pay",
      req(a.id), `${who} sent requisition ${n(req(a.id))} for sign-off.`);
    case "pur-req-takeback": return make("purchase.req-taken-back", "pay",
      req(a.id), `${who} took back requisition ${n(req(a.id))} before ` +
      "anyone signed it.");
    case "pur-req-decide": return make(a.verdict === "sign-off"
      ? "purchase.req-signed-off" : "purchase.req-declined", "pay",
    req(a.id), `${who} ${a.verdict === "sign-off" ? "signed off"
      : "declined"} a step of requisition ${n(req(a.id))}.` +
      (a.verdict === "decline" ? GIVEN : ""));
    case "pur-req-undo": return make("purchase.req-decision-undone",
      "pay", req(a.id), `${who} took back their decision on requisition ` +
      `${n(req(a.id))}.`);
    case "pur-rfq-save": {
      const sub = a.rfq.id === "" ? { kind: "rfq", id: "new",
        label: numberOf("RFQ", p.next.rfq) } : rfq(a.rfq.id);
      const from = a.rfq.reqId === null ? "" : ` from requisition ` +
        n(req(a.rfq.reqId));
      return make(a.rfq.id === "" ? "purchase.rfq-opened"
        : "purchase.rfq-edited", "pay", sub, `${who} ${a.rfq.id === ""
        ? "opened" : "changed"} request for quotes ${n(sub)}${from}, ` +
        `asking ${a.rfq.supplierIds.length} supplier` +
        `${a.rfq.supplierIds.length === 1 ? "" : "s"}.`);
    }
    case "pur-rfq-quote": return make("purchase.rfq-quote-recorded",
      "pay", rfq(a.id), `${who} recorded the quote of ` +
      `${supName(a.quote.supplierId)} on ${n(rfq(a.id))}.`);
    case "pur-rfq-award": return make("purchase.rfq-awarded", "pay",
      rfq(a.id), `${who} awarded ${n(rfq(a.id))} to ` +
      `${supName(a.supplierId)}` + (a.reason.trim() === "" ? "."
        : "; a reason was given."));
    case "pur-rfq-unaward": return make("purchase.rfq-award-undone",
      "pay", rfq(a.id), `${who} took back the award of ${n(rfq(a.id))}.`);
    case "pur-rfq-cancel": return make("purchase.rfq-cancelled", "pay",
      rfq(a.id), `${who} cancelled ${n(rfq(a.id))}; a reason was given.`);
  }
}
