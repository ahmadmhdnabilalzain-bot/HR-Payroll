import type { World } from "../../src/payables/model";
import {
  PURCHASE_INITIAL, type Invoice, type Order, type OrderLine,
  type PurchaseState, type Receipt, type Requisition,
} from "../../src/purchase/model";
import { sayIn, type RepCtx } from "../../src/purchase/report-ctx";

/**
 * A hand-built purchase slice with known answers (today 20 Nov 2026):
 * PO-0001 Alpha, nothing in, promised 10 Nov: overdue, 1,000.00 open.
 * PO-0002 Alpha, partly in and part billed (5 at 51.00 on a 50.00
 *   line): ordered 1,100.00, received 600.00, billed 250.00, open
 *   850.00, accrued 350.00, promised 25 Nov.
 * PO-0003 Beta, all in on 8 Nov (promised 6 Nov) and all billed.
 * PO-0004 Beta draft, PO-0005 Alpha cancelled: never counted.
 * REQ-0001 signed off, no order (estimate 45.00); REQ-0002 ordered.
 */
export const TODAY = "2026-11-20";

const line = (id: string, qtyMilli: number, unitFils: number,
  description = `Item ${id}`): OrderLine => ({ id, description, qtyMilli,
  unitFils, taxCode: "SR", account: "6670", itemId: null });

const order = (id: string, n: number, supplierId: string,
  costCentre: string, state: Order["state"], deliveryDate: string,
  lines: OrderLine[], reqId: string | null = null): Order => ({
  id, number: `PO-000${n}`, version: 1, supplierId, reqId, rfqId: null,
  costCentre, lines, terms: { payDays: 30, deliveryDate, deliverTo: "Store",
    notes: "" }, state, route: ["department-head"],
  signs: [{ role: "department-head", by: "emp-m", on: "2026-11-01",
    verdict: "sign-off", reason: "" }], versions: [], by: "emp-h",
  on: "2026-11-01", submittedBy: "emp-h", sentOn: "2026-11-02",
  closedOn: null, closeReason: "" });

const receipt = (id: string, orderId: string, date: string,
  lines: Receipt["lines"]): Receipt => ({ id, number: id.toUpperCase(),
  orderId, date, lines, deliveryNote: "DN", note: "", by: "emp-h",
  on: date });

const invoice = (id: string, n: number, orderId: string,
  lines: Invoice["lines"], state: Invoice["state"] = "handed-off")
  : Invoice => ({ id, number: `PI-000${n}`, orderId, supplierRef: `S-${n}`,
  issueDate: "2026-11-14", dueDate: "2026-12-14", lines, state,
  exceptionReason: "", billId: null, by: "emp-f", on: "2026-11-14",
  handedBy: state === "handed-off" ? "emp-f" : null,
  handedOn: state === "handed-off" ? "2026-11-14" : null });

const req = (id: string, n: number, state: Requisition["state"],
  extra: Partial<Requisition> = {}): Requisition => ({ id,
  number: `REQ-000${n}`, title: `Need ${n}`, costCentre: "ADM",
  neededBy: "2026-12-01", lines: [{ id: `w${n}`, description: "Paper",
    qtyMilli: 3000, estUnitFils: 1500, account: "6670", itemId: null }],
  state, route: ["department-head"], signs: state === "signed-off"
    ? [{ role: "department-head", by: "emp-m", on: "2026-11-03",
      verdict: "sign-off", reason: "" }] : [],
  note: "", by: "emp-a", on: "2026-11-03", submittedBy: "emp-a",
  ...extra });

export const P: PurchaseState = {
  ...PURCHASE_INITIAL,
  requisitions: [req("req-1", 1, "signed-off"),
    req("req-2", 2, "signed-off")],
  orders: [
    order("po-1", 1, "sup-a", "ADM", "sent", "2026-11-10",
      [line("l1", 10_000, 10_000)], "req-2"),
    order("po-2", 2, "sup-a", "OPS", "sent", "2026-11-25",
      [line("l2", 20_000, 5_000, "Cement"), line("l3", 4_000, 2_500)]),
    order("po-3", 3, "sup-b", "ADM", "sent", "2026-11-06",
      [line("l4", 2_000, 30_000)]),
    order("po-4", 4, "sup-b", "ADM", "draft", "2026-11-01",
      [line("l5", 1_000, 1_000)]),
    order("po-5", 5, "sup-a", "OPS", "cancelled", "2026-11-01",
      [line("l6", 1_000, 1_000)]),
  ],
  receipts: [
    receipt("grn-1", "po-2", "2026-11-12", [
      { orderLineId: "l2", qtyMilli: 10_000 },
      { orderLineId: "l3", qtyMilli: 4_000 }]),
    receipt("grn-2", "po-3", "2026-11-05", [
      { orderLineId: "l4", qtyMilli: 1_000 }]),
    receipt("grn-3", "po-3", "2026-11-08", [
      { orderLineId: "l4", qtyMilli: 1_000 }]),
  ],
  invoices: [
    invoice("pi-1", 1, "po-2", [{ orderLineId: "l2", qtyMilli: 5_000,
      unitFils: 5_100 }]),
    invoice("pi-2", 2, "po-3", [{ orderLineId: "l4", qtyMilli: 2_000,
      unitFils: 30_000 }]),
    invoice("pi-3", 3, "po-2", [{ orderLineId: "l3", qtyMilli: 4_000,
      unitFils: 2_500 }], "entered"),
  ],
};

const sup = (id: string, name: string) => ({ id, name, nameAr: name,
  trn: "", address: "", by: "emp-h", on: "2026-10-01" });

export const PAY: World = { suppliers: [sup("sup-a", "Alpha Trading"),
  sup("sup-b", "Beta Supplies"), sup("sup-c", "Gamma Idle")],
changes: [], bills: [], batches: [], statement: [] };

const CENTRES: Record<string, string> = { ADM: "Administration",
  OPS: "Operations" };

export function ctx(p: PurchaseState = P, lang: "en" | "ar" = "en")
  : RepCtx {
  return { p, pay: PAY, today: TODAY, lang, say: sayIn(lang),
    supplier: (id) => PAY.suppliers.find((x) => x.id === id)?.name ?? "",
    centre: (id) => CENTRES[id] ?? id,
    day: (iso) => iso ?? "" };
}
