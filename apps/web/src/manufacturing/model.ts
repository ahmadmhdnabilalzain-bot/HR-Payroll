/**
 * Manufacturing in the demo: parts, bills of materials, routings, work
 * centres, production orders, material issues, finished goods receipts,
 * scrap and rework, MRP runs and OEE logs. Plain data; the rules are in
 * pure functions (math/, world.ts) so they are tested without a screen.
 *
 * Quantities are whole numbers (a unit is a unit). Money is whole fils
 * in a safe integer, never a float. Every event keeps the value it
 * carried when it happened (issue, receipt, operation), so history is
 * never re-priced and the books read the same figure as the screen.
 * Percentages are whole basis points (10 000 = 100 %).
 */
export type Fils = number;

export const MAX_FILS = 1_000_000_000_000;
export const MAX_QTY = 1_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;
export const isQty = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 1 && n <= MAX_QTY;
export const isCount = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_QTY;

/** raw: bought. sub: made here and used in another BOM. finished:
 * made here and sold. */
export type PartKind = "raw" | "sub" | "finished";
export const PART_KINDS: readonly PartKind[] = ["raw", "sub", "finished"];

export interface Part {
  id: string;
  /** Unique, capitals, no spaces: "TMB-OAK". */
  code: string;
  name: string;
  nameAr: string;
  /** A unit id from the stock module's list ("each", "metre" ...). */
  unit: string;
  kind: PartKind;
  /** Standard cost of a bought part, fils. A made part is rolled up
   * from its BOM and routing, so this is 0 for it. */
  stdCost: Fils;
  /** Days from order to receipt (bought) or to completion (made). */
  leadDays: number;
  /** Orders are rounded up to a multiple of this (at least 1). */
  lotSize: number;
  /** Kept in hand; planning treats it as not available. */
  safety: number;
  /** On hand before the module's first event. History: posts nothing. */
  opening: number;
  /** The stock item code this part is also known by ("" for none). */
  stockCode: string;
  /** Who it is bought from (free text, fictional), "" for made. */
  supplier: string;
  by: string;
  on: string;
}

export type PartFields = Pick<Part, "code" | "name" | "nameAr" | "unit" |
  "kind" | "stdCost" | "leadDays" | "lotSize" | "safety" | "stockCode" |
  "supplier">;

export interface Centre {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  /** Working minutes in a day at this centre. */
  minutesPerDay: number;
  /** Standard labour and overhead rates, fils per hour. */
  labourPerHour: Fils;
  overheadPerHour: Fils;
  by: string;
  on: string;
}

export type CentreFields = Pick<Centre, "code" | "name" | "nameAr" |
  "minutesPerDay" | "labourPerHour" | "overheadPerHour">;

export type BomStatus = "draft" | "active" | "retired";

export interface BomLine {
  id: string;
  partId: string;
  qty: number;
  /** Allowed loss, basis points. */
  scrapBp: number;
  /** Lines sharing a non-empty group are alternatives of one need;
   * the first listed is the primary. */
  altGroup: string;
}

export interface Bom {
  id: string;
  partId: string;
  version: number;
  status: BomStatus;
  note: string;
  lines: BomLine[];
  by: string;
  on: string;
}

export interface Op {
  seq: number;
  /** "" for a subcontract step. */
  wcId: string;
  name: string;
  setupMin: number;
  runMinPerUnit: number;
  /** A supplier name for a subcontract step, "" for in-house. */
  supplier: string;
  /** Subcontract fee per unit, fils. */
  feePerUnit: Fils;
}

export interface Routing {
  id: string;
  partId: string;
  name: string;
  ops: Op[];
  by: string;
  on: string;
}

export type OrderState = "draft" | "released" | "inprogress" | "done" |
  "cancelled";

/** Cost per unit by kind, frozen when the order is released. */
export interface Unit4 {
  material: Fils;
  labour: Fils;
  overhead: Fils;
  subcontract: Fils;
}

export type OpState = "todo" | "sent" | "done";

export interface OpRun {
  seq: number;
  state: OpState;
  minutes: number;
  sentOn: string;
  backOn: string;
}

export interface Reserve {
  partId: string;
  qty: number;
}

export interface Closed {
  date: string;
  by: string;
  /** Actual less standard, split (positive = costlier than standard). */
  total: Fils;
  materialUsage: Fils;
  conversion: Fils;
  subcontract: Fils;
}

export interface Order {
  id: string;
  /** "MO-0001". */
  number: string;
  partId: string;
  qty: number;
  bomId: string;
  routingId: string;
  state: OrderState;
  start: string;
  due: string;
  /** The alternative chosen per group (group -> part id). */
  choose: Record<string, string>;
  reserved: Reserve[];
  std: Unit4;
  ops: OpRun[];
  source: "manual" | "mrp";
  plannedId: string;
  note: string;
  releasedOn: string;
  closed: Closed | null;
  /** True for history from before the module: posts nothing. */
  seed: boolean;
  by: string;
  on: string;
}

export interface Issue {
  id: string;
  orderId: string;
  partId: string;
  /** Units out of the store (positive) or returned (negative). */
  qty: number;
  date: string;
  value: Fils;
  seed: boolean;
  by: string;
}

export interface Receipt {
  id: string;
  orderId: string;
  qty: number;
  date: string;
  /** At standard cost. */
  value: Fils;
  seed: boolean;
  by: string;
}

export type ScrapKind = "scrap" | "rework";

export interface Scrap {
  id: string;
  orderId: string;
  kind: ScrapKind;
  qty: number;
  /** Rework only: minutes spent and where. */
  minutes: number;
  wcId: string;
  reason: string;
  date: string;
  by: string;
}

/** One finished operation: what was absorbed into the order. */
export interface OpLog {
  id: string;
  orderId: string;
  seq: number;
  kind: "run" | "rework" | "sub";
  wcId: string;
  minutes: number;
  labour: Fils;
  overhead: Fils;
  /** Subcontract fee, accrued to the supplier. */
  fee: Fils;
  /** Rework only: the scrap row written with it. */
  scrapId?: string;
  date: string;
  seed: boolean;
  by: string;
}

export interface Demand {
  id: string;
  partId: string;
  qty: number;
  date: string;
  /** Where the demand comes from, in words ("Customer order, demo"). */
  source: string;
  by: string;
  on: string;
}

/** A purchase order already open for a part (fictional, demo). */
export interface OpenBuy {
  id: string;
  partId: string;
  qty: number;
  date: string;
  ref: string;
}

export interface Planned {
  id: string;
  partId: string;
  kind: "make" | "buy";
  qty: number;
  dueDate: string;
  releaseDate: string;
  late: boolean;
  reason: string;
  state: "open" | "converted" | "dismissed";
  /** The production order or purchase request it became. */
  madeRef: string;
}

export interface MrpRun {
  id: string;
  date: string;
  by: string;
  /** Days looked ahead. */
  horizon: number;
  planned: string[];
  shortages: { partId: string; date: string; short: number }[];
}

/** A purchase request kept here while Purchase is not in the copy. */
export interface Req {
  id: string;
  partId: string;
  qty: number;
  needBy: string;
  supplier: string;
  plannedId: string;
  via: "manufacturing" | "purchase";
  by: string;
  on: string;
}

export interface OeeLog {
  id: string;
  wcId: string;
  date: string;
  plannedMin: number;
  downMin: number;
  idealMinPerUnit: number;
  units: number;
  good: number;
  by: string;
}

export interface MfgNext {
  part: number; centre: number; bom: number; routing: number;
  order: number; issue: number; receipt: number; scrap: number;
  oplog: number; demand: number; run: number; planned: number;
  req: number; oee: number; line: number;
}

export interface MfgState {
  parts: Part[];
  centres: Centre[];
  boms: Bom[];
  routings: Routing[];
  orders: Order[];
  issues: Issue[];
  receipts: Receipt[];
  scraps: Scrap[];
  opLogs: OpLog[];
  demand: Demand[];
  openBuys: OpenBuy[];
  planned: Planned[];
  runs: MrpRun[];
  reqs: Req[];
  oee: OeeLog[];
  next: MfgNext;
}

export interface MfgSlice {
  mfg: MfgState;
}

export const MFG_EMPTY: MfgState = {
  parts: [], centres: [], boms: [], routings: [],
  orders: [], issues: [], receipts: [], scraps: [], opLogs: [],
  demand: [], openBuys: [], planned: [], runs: [], reqs: [], oee: [],
  next: { part: 1, centre: 1, bom: 1, routing: 1, order: 1, issue: 1,
    receipt: 1, scrap: 1, oplog: 1, demand: 1, run: 1, planned: 1,
    req: 1, oee: 1, line: 1 },
};
