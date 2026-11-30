import { SEED_RFQS } from "./seed-rfq";
import type {
  Invoice,
  Order,
  OrderLine,
  Receipt,
  Requisition,
  Signature,
  WantLine,
} from "./model";

/**
 * The company's purchasing before anyone acts in the demo, so the
 * Purchase screens are not empty. All of it is fictional: the suppliers
 * are Payables' seeded ones (sup-s1..s5), the cost centre is the
 * company's Operations centre, the people are the demo's own seats
 * (the purchasing officer raises and buys, the Operations department
 * head and the General manager sign). Only the department head is
 * asked anything at the start, so the General manager's Home is as
 * before. Dates sit before the demo clock
 * (27 Oct 2026); due and delivery dates may lie after it.
 *
 * What it shows:
 * - REQ-0001 signed off (it became PO-0002); REQ-0002 waiting for the
 *   department head.
 * - PO-0001, Cloudline: sent, received in full (GRN-0001) and billed in
 *   full: PI-0001 was handed to Payables as its seeded bill bill-s4
 *   (CL-88107, net 1,200,000 fils and VAT 60,000).
 * - PO-0002, Gulf Peak: sent, 6 of 10 received (GRN-0002), two bills
 *   entered: PI-0002 matches (4 at the order price), PI-0003 does not
 *   (2 at a higher price, beyond the default tolerance).
 * - PO-0003, Desert Rose: waiting for the department head.
 * - RFQ-0001 (awarded, PO-0002 stands on it) and RFQ-0002 (open): see
 *   seed-rfq.ts.
 *
 * Like Payables' seed, this is history from before the ledger's window:
 * `purchasePostings` skips every seeded receipt and bill (`SEEDED`), so
 * the untouched story's ledger and headline figures do not move.
 */
const BUYER = "emp-028";
const HEAD = "emp-016";
const GM = "emp-001";
const CENTRE = "CC-130";

const sign = (role: Signature["role"], by: string, on: string)
  : Signature => ({ role, by, on, verdict: "sign-off", reason: "" });

const want = (id: string, description: string, units: number,
  estUnitFils: number): WantLine => ({ id, description,
  qtyMilli: units * 1000, estUnitFils, account: "6110", itemId: null });

export const SEED_REQS: readonly Requisition[] = [
  { id: "req-s1", number: "REQ-0001",
    title: "Docking stations for the operations floor",
    costCentre: CENTRE, neededBy: "2026-11-05",
    lines: [want("ln-s1", "Laptop docking station", 10, 34_000)],
    state: "signed-off", route: ["department-head"],
    signs: [sign("department-head", HEAD, "2026-10-03")],
    note: "Ten desks moved to hot-desking.", by: BUYER, on: "2026-10-02",
    submittedBy: BUYER },
  { id: "req-s2", number: "REQ-0002", title: "Archive boxes and labels",
    costCentre: CENTRE, neededBy: "2026-11-16",
    lines: [want("ln-s2", "Archive box, double wall", 40, 4_500),
      want("ln-s3", "Label roll, 500 labels", 10, 2_500)],
    state: "waiting", route: ["department-head"], signs: [],
    note: "Year-end file storage.", by: BUYER, on: "2026-10-26",
    submittedBy: BUYER },
];

const line = (id: string, description: string, units: number,
  unitFils: number, account: string): OrderLine => ({ id, description,
  qtyMilli: units * 1000, unitFils, taxCode: "SR", account, itemId: null });

const order = (o: Pick<Order, "id" | "number" | "supplierId" | "reqId" |
  "lines" | "state" | "route" | "signs" | "on" | "sentOn"> &
  { rfqId?: string },
  deliveryDate: string): Order => ({ rfqId: null, ...o, version: 1,
  costCentre: CENTRE, terms: { payDays: 30, deliveryDate,
    deliverTo: "Head office, operations floor", notes: "" },
  versions: [], by: BUYER, submittedBy: BUYER, closedOn: null,
  closeReason: "" });

export const SEED_ORDERS: readonly Order[] = [
  order({ id: "po-s1", number: "PO-0001", supplierId: "sup-s4",
    reqId: null, lines: [line("ln-s4", "Annual software licence", 20,
      60_000, "6120")], state: "sent",
    route: ["department-head", "gm"],
    signs: [sign("department-head", HEAD, "2026-09-22"),
      sign("gm", GM, "2026-09-23")],
    on: "2026-09-21", sentOn: "2026-09-24" }, "2026-10-01"),
  order({ id: "po-s2", number: "PO-0002", supplierId: "sup-s1",
    reqId: "req-s1", rfqId: "rfq-s1", lines: [line("ln-s5",
      "Laptop docking station", 10, 34_000, "6110")], state: "sent",
    route: ["department-head"],
    signs: [sign("department-head", HEAD, "2026-10-07")],
    on: "2026-10-06", sentOn: "2026-10-08" }, "2026-11-05"),
  order({ id: "po-s3", number: "PO-0003", supplierId: "sup-s3",
    reqId: null, lines: [line("ln-s6", "A4 copy paper, box of 5 reams",
      48, 7_500, "6110"), line("ln-s7", "Toner cartridge, black", 7,
      18_500, "6110")], state: "waiting", route: ["department-head"],
    signs: [], on: "2026-10-23", sentOn: null }, "2026-11-10"),
];

export const SEED_RECEIPTS: readonly Receipt[] = [
  { id: "grn-s1", number: "GRN-0001", orderId: "po-s1", date: "2026-10-01",
    lines: [{ orderLineId: "ln-s4", qtyMilli: 20_000 }],
    deliveryNote: "CL-DN-5520", note: "Licence keys received by email.",
    by: BUYER, on: "2026-10-01" },
  { id: "grn-s2", number: "GRN-0002", orderId: "po-s2", date: "2026-10-20",
    lines: [{ orderLineId: "ln-s5", qtyMilli: 6_000 }],
    deliveryNote: "GP-DN-2291", note: "Four to follow.", by: BUYER,
    on: "2026-10-20" },
];

const bill = (i: Pick<Invoice, "id" | "number" | "orderId" |
  "supplierRef" | "issueDate" | "dueDate" | "lines" | "on">): Invoice =>
  ({ ...i, state: "entered", exceptionReason: "", billId: null, by: BUYER,
    handedBy: null, handedOn: null });

export const SEED_INVOICES: readonly Invoice[] = [
  { ...bill({ id: "pi-s1", number: "PI-0001", orderId: "po-s1",
    supplierRef: "CL-88107", issueDate: "2026-10-12",
    dueDate: "2026-11-12", on: "2026-10-12",
    lines: [{ orderLineId: "ln-s4", qtyMilli: 20_000, unitFils: 60_000 }] }),
  state: "handed-off", billId: "bill-s4", handedBy: BUYER,
  handedOn: "2026-10-12" },
  bill({ id: "pi-s2", number: "PI-0002", orderId: "po-s2",
    supplierRef: "GP-2026-0431", issueDate: "2026-10-21",
    dueDate: "2026-11-20", on: "2026-10-22",
    lines: [{ orderLineId: "ln-s5", qtyMilli: 4_000, unitFils: 34_000 }] }),
  bill({ id: "pi-s3", number: "PI-0003", orderId: "po-s2",
    supplierRef: "GP-2026-0436", issueDate: "2026-10-23",
    dueDate: "2026-11-22", on: "2026-10-24",
    lines: [{ orderLineId: "ln-s5", qtyMilli: 2_000, unitFils: 36_000 }] }),
];

/** Every seeded row's id: these post nothing and wait on no one. */
export const SEEDED: ReadonlySet<string> = new Set([
  ...SEED_REQS, ...SEED_RFQS, ...SEED_ORDERS, ...SEED_RECEIPTS,
  ...SEED_INVOICES,
].map((x) => x.id));

/** The counters after the seed: what the next row made is numbered. */
export const SEED_NEXT = { req: 3, rfq: 3, order: 4, receipt: 3,
  invoice: 4, line: 10 } as const;
