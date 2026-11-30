import {
  MFG_EMPTY,
  type Bom,
  type BomLine,
  type Centre,
  type Demand,
  type MfgState,
  type OeeLog,
  type OpenBuy,
  type Receipt,
  type Op,
  type Order,
  type Part,
  type PartKind,
  type Routing,
} from "./model";

/**
 * The demo workshop (fictional): a small joinery that makes oak desks
 * and shelf units. Zarqan Demo Bank is not a manufacturer, so the module
 * carries its own small entity, "Dunes Workshop". Every figure is made
 * up. The seed posts NOTHING to the books and holds no stock movement
 * that the stock module reads: opening quantities are history from
 * before the ledger's window, and the one finished order is marked
 * `seed`. No headline figure of the demo story moves.
 *
 * The seed is plain data inside the initial state, so a reducer works
 * on it exactly as on anything a person adds.
 */
export const WORKSHOP = { en: "Dunes Workshop (demo)",
  ar: "ورشة الكثبان (تجريبية)" };

const MAKER = "emp-027";
const OPENED = "2026-09-30";

const part = (n: number, code: string, name: string, nameAr: string,
  unit: string, kind: PartKind, std: number, lead: number, lot: number,
  safety: number, opening: number, supplier: string): Part => ({
  id: `part-s${n}`, code, name, nameAr, unit, kind, stdCost: std,
  leadDays: lead, lotSize: lot, safety, opening, stockCode: "",
  supplier, by: MAKER, on: OPENED });

export const SEED_PARTS: readonly Part[] = [
  part(1, "TMB-OAK", "Oak board, 2 m", "لوح بلوط، ٢ م", "each", "raw",
    4500, 10, 20, 10, 120, "Gulf Timber Trading (demo)"),
  part(2, "TMB-ASH", "Ash board, 2 m", "لوح دردار، ٢ م", "each", "raw",
    3900, 10, 20, 0, 40, "Gulf Timber Trading (demo)"),
  part(3, "LEG-STL", "Steel table leg", "ساق طاولة فولاذية", "each", "raw",
    2800, 14, 20, 8, 80, "Emirates Metal Works (demo)"),
  part(4, "SCR-M6", "Screw pack, M6", "عبوة براغي M6", "pack", "raw",
    350, 5, 50, 40, 400, "Al Noor Fixings (demo)"),
  part(5, "VNH-CL", "Clear varnish", "ورنيش شفاف", "litre", "raw",
    2200, 7, 10, 5, 60, "Al Noor Fixings (demo)"),
  part(6, "PAD-FT", "Felt foot pad set", "طقم وسادات لباد", "set", "raw",
    600, 7, 20, 0, 30, "Al Noor Fixings (demo)"),
  part(7, "TOP-OAK", "Desk top, oak, finished", "سطح مكتب بلوط مُشطّب",
    "each", "sub", 0, 3, 5, 0, 4, ""),
  part(8, "LEG-SET", "Leg set, coated", "طقم أرجل مطلي", "set", "sub",
    0, 4, 5, 0, 6, ""),
  part(9, "DSK-140", "Desk, oak, 140 cm", "مكتب بلوط ١٤٠ سم", "each",
    "finished", 0, 2, 5, 0, 3, ""),
  part(10, "SHL-80", "Shelf unit, 80 cm", "وحدة رفوف ٨٠ سم", "each",
    "finished", 0, 2, 5, 0, 2, ""),
];

const centre = (n: number, code: string, name: string, nameAr: string,
  labour: number, over: number): Centre => ({ id: `wc-s${n}`, code, name,
  nameAr, minutesPerDay: 480, labourPerHour: labour, overheadPerHour: over,
  by: MAKER, on: OPENED });

export const SEED_CENTRES: readonly Centre[] = [
  centre(1, "SAW", "Cutting", "القص", 3500, 2500),
  centre(2, "ASM", "Assembly", "التجميع", 4000, 3000),
  centre(3, "FIN", "Finishing", "التشطيب", 3800, 2800),
];

const line = (n: number, partId: string, qty: number, scrapBp = 0,
  altGroup = ""): BomLine => ({ id: `bl-s${n}`, partId, qty, scrapBp,
  altGroup });

const bom = (n: number, partId: string, lines: BomLine[], note: string)
  : Bom => ({ id: `bom-s${n}`, partId, version: 1, status: "active", note,
  lines, by: MAKER, on: OPENED });

export const SEED_BOMS: readonly Bom[] = [
  bom(1, "part-s7", [line(1, "part-s1", 2, 500, "board"),
    line(2, "part-s2", 2, 500, "board"), line(3, "part-s5", 1)],
  "Oak top; ash may stand in for oak."),
  bom(2, "part-s8", [line(4, "part-s3", 4), line(5, "part-s6", 1),
    line(6, "part-s4", 1)], "Four legs, felt pads, one screw pack."),
  bom(3, "part-s9", [line(7, "part-s7", 1), line(8, "part-s8", 1),
    line(9, "part-s4", 2)], "Top, legs and two screw packs."),
  bom(4, "part-s10", [line(10, "part-s1", 4, 500), line(11, "part-s4", 8),
    line(12, "part-s5", 1)], "Four oak boards, screws, varnish."),
];

const op = (seq: number, wcId: string, name: string, setup: number,
  run: number, supplier = "", fee = 0): Op => ({ seq, wcId, name,
  setupMin: setup, runMinPerUnit: run, supplier, feePerUnit: fee });

const routing = (n: number, partId: string, name: string, ops: Op[])
  : Routing => ({ id: `rt-s${n}`, partId, name, ops, by: MAKER,
  on: OPENED });

export const SEED_ROUTINGS: readonly Routing[] = [
  routing(1, "part-s7", "Desk top", [op(10, "wc-s1", "Cut boards", 20, 12),
    op(20, "wc-s3", "Sand and varnish", 10, 15)]),
  routing(2, "part-s8", "Leg set", [op(10, "wc-s1", "Cut and drill", 10, 5),
    op(20, "", "Powder coat", 0, 0, "Gulf Coating Works (demo)", 1500),
    op(30, "wc-s2", "Fit pads", 5, 4)]),
  routing(3, "part-s9", "Desk", [op(10, "wc-s2", "Assemble desk", 15, 25)]),
  routing(4, "part-s10", "Shelf unit", [
    op(10, "wc-s2", "Assemble shelf", 10, 20),
    op(20, "wc-s3", "Varnish", 10, 10)]),
];

const demand = (n: number, partId: string, qty: number, date: string,
  source: string): Demand => ({ id: `dem-s${n}`, partId, qty, date, source,
  by: MAKER, on: OPENED });

export const SEED_DEMAND: readonly Demand[] = [
  demand(1, "part-s9", 12, "2026-12-10", "Customer order, demo"),
  demand(2, "part-s9", 20, "2026-12-28", "Forecast, demo"),
  demand(3, "part-s10", 8, "2026-12-16", "Customer order, demo"),
];

export const SEED_BUYS: readonly OpenBuy[] = [
  { id: "buy-s1", partId: "part-s1", qty: 100, date: "2026-12-03",
    ref: "PO-DEMO-1" },
];

const order = (n: number, partId: string, qty: number, due: string,
  state: Order["state"], extra: Partial<Order> = {}): Order => ({
  id: `mo-s${n}`, number: `MO-${String(n).padStart(4, "0")}`, partId, qty,
  bomId: "", routingId: "", state, start: "", due, choose: {},
  reserved: [], std: { material: 0, labour: 0, overhead: 0,
    subcontract: 0 }, ops: [], source: "manual", plannedId: "", note: "",
  releasedOn: "", closed: null, seed: false, by: MAKER, on: OPENED,
  ...extra });

/** One finished order from before the module (history, posts nothing),
 * and two drafts a person can release. */
export const SEED_ORDERS: readonly Order[] = [
  order(1, "part-s9", 5, "2026-10-14", "done", { bomId: "bom-s3",
    routingId: "rt-s3", start: "2026-10-12", releasedOn: "2026-10-12",
    seed: true, note: "Built before the module; for the history.",
    std: { material: 30000, labour: 1700, overhead: 1300,
      subcontract: 0 }, ops: [{ seq: 10, state: "done", minutes: 150,
      sentOn: "", backOn: "" }], closed: { date: "2026-10-14", by: MAKER,
      total: 1850, materialUsage: 800, conversion: 1050,
      subcontract: 0 } }),
  order(2, "part-s9", 10, "2026-11-20", "draft", { start: "2026-11-16" }),
  order(3, "part-s10", 6, "2026-11-25", "draft", { start: "2026-11-23" }),
];

export const SEED_RECEIPTS: readonly Receipt[] = [
  { id: "rcv-s1", orderId: "mo-s1", qty: 5, date: "2026-10-14",
    value: 165000, seed: true, by: MAKER },
];

export const SEED_OEE: readonly OeeLog[] = [
  { id: "oee-s1", wcId: "wc-s1", date: "2026-10-20", plannedMin: 480,
    downMin: 40, idealMinPerUnit: 5, units: 70, good: 68, by: MAKER },
  { id: "oee-s2", wcId: "wc-s2", date: "2026-10-20", plannedMin: 480,
    downMin: 60, idealMinPerUnit: 25, units: 14, good: 14, by: MAKER },
  { id: "oee-s3", wcId: "wc-s3", date: "2026-10-20", plannedMin: 480,
    downMin: 30, idealMinPerUnit: 15, units: 26, good: 25, by: MAKER },
];

export const MFG_SEEDED: MfgState = { ...MFG_EMPTY,
  parts: [...SEED_PARTS], centres: [...SEED_CENTRES],
  boms: [...SEED_BOMS], routings: [...SEED_ROUTINGS],
  orders: [...SEED_ORDERS], receipts: [...SEED_RECEIPTS],
  demand: [...SEED_DEMAND],
  openBuys: [...SEED_BUYS], oee: [...SEED_OEE],
  next: { part: 11, centre: 4, bom: 5, routing: 5, order: 4, issue: 1,
    receipt: 2, scrap: 1, oplog: 1, demand: 4, run: 1, planned: 1,
    req: 1, oee: 4, line: 13 } };
