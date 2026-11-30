import {
  DEFAULT_SETUP,
  TILL,
  type Counts,
  type Fils,
  type PosSetup,
  type PosState,
  type Product,
  type Return,
  type Sale,
  type Shift,
  type Signoff,
} from "./model";
import { SEED_PRODUCTS, SEED_RETURNS, SEED_SALES, SEED_SHIFTS }
  from "./seed";

/** The state's own rows with the seeded ones in front. */
export interface World {
  products: Product[];
  sales: Sale[];
  shifts: Shift[];
  returns: Return[];
  signoffs: Signoff[];
  setup: PosSetup;
  offline: boolean;
}

export function world(p: PosState): World {
  const products = [...SEED_PRODUCTS, ...p.products].map((x): Product =>
    p.edits[x.id] === undefined ? x : { ...x, ...p.edits[x.id]! });
  return { products, sales: [...SEED_SALES, ...p.sales],
    shifts: [...SEED_SHIFTS, ...p.shifts],
    returns: [...SEED_RETURNS, ...p.returns], signoffs: p.signoffs,
    setup: p.setup ?? DEFAULT_SETUP, offline: p.offline };
}

export const productOf = (w: World, id: string): Product | undefined =>
  w.products.find((x) => x.id === id);
export const saleOf = (w: World, id: string): Sale | undefined =>
  w.sales.find((x) => x.id === id);
export const shiftOf = (w: World, id: string): Shift | undefined =>
  w.shifts.find((x) => x.id === id);
export const returnOf = (w: World, id: string): Return | undefined =>
  w.returns.find((x) => x.id === id);
export const openShift = (w: World): Shift | undefined =>
  w.shifts.find((x) => x.status === "open");

/** A receipt by its number, or by the number typed or scanned as the
 * receipt's barcode (the same text, any case, spaces ignored). */
export const saleByNumber = (w: World, text: string): Sale | undefined => {
  const t = text.replace(/\s+/g, "").toUpperCase();
  return t === "" ? undefined : w.sales.find((x) => x.number === t);
};

/** Units, net and VAT already taken back from one sale line. */
export function returnedOf(w: World, lineId: string):
  { qty: number; net: Fils; vat: Fils } {
  const out = { qty: 0, net: 0, vat: 0 };
  for (const r of w.returns) {
    for (const l of r.lines) {
      if (l.lineId !== lineId) continue;
      out.qty += l.qty;
      out.net += l.net;
      out.vat += l.vat;
    }
  }
  return out;
}

export const paidBy = (s: Sale, m: "cash" | "card"): Fils =>
  s.payments.filter((p) => p.method === m)
    .reduce((a, p) => a + p.amount, 0);

export const refundedBy = (w: World, saleId: string, m: "cash" | "card"):
  Fils => w.returns.filter((r) => r.saleId === saleId)
  .reduce((a, r) => a + r.refunds.filter((x) => x.method === m)
    .reduce((b, x) => b + x.amount, 0), 0);

/** What one shift took, from its sales and the returns made in it. */
export interface Stats {
  count: number;
  returns: number;
  net: Fils;
  vat: Fils;
  total: Fils;
  cashSales: Fils;
  cardSales: Fils;
  cashRefunds: Fils;
  cardRefunds: Fils;
  /** Net and VAT given back (a return is dated in the shift that took
   * it, whatever shift made the sale). */
  retNet: Fils;
  retVat: Fils;
  /** Float + cash sales - cash refunds. */
  expected: Fils;
  queued: number;
}

export function statsOf(w: World, sh: Shift): Stats {
  const sales = w.sales.filter((x) => x.shiftId === sh.id &&
    x.void === null);
  const rets = w.returns.filter((x) => x.shiftId === sh.id);
  const sum = (f: (x: Sale) => number): number =>
    sales.reduce((a, x) => a + f(x), 0);
  const rsum = (f: (x: Return) => number): number =>
    rets.reduce((a, x) => a + f(x), 0);
  const refund = (m: "cash" | "card"): number => rsum((r) => r.refunds
    .filter((x) => x.method === m).reduce((a, x) => a + x.amount, 0));
  const cashSales = sum((x) => paidBy(x, "cash"));
  const cashRefunds = refund("cash");
  return { count: sales.length, returns: rets.length,
    net: sum((x) => x.net), vat: sum((x) => x.vat),
    total: sum((x) => x.total), cashSales,
    cardSales: sum((x) => paidBy(x, "card")), cashRefunds,
    cardRefunds: refund("card"), retNet: rsum((x) => x.net),
    retVat: rsum((x) => x.vat),
    expected: sh.float + cashSales - cashRefunds,
    queued: sales.filter((x) => x.sync === "queued").length };
}

/** The next number for a till's sales, returns and shifts. */
export const nextSeq = (w: World, till: string = TILL):
  { sale: number; ret: number; shift: number } => ({
  sale: w.sales.filter((x) => x.till === till).length + 1,
  ret: w.returns.length + 1, shift: w.shifts.length + 1 });

/** The next demo terminal reference: one per card step, never reused. */
export const nextDemoRef = (w: World): number =>
  w.sales.reduce((a, s) => a + s.payments
    .filter((p) => p.method === "card").length, 0) +
  w.returns.reduce((a, r) => a + r.refunds
    .filter((x) => x.method === "card").length, 0) + 1;

/** A cash count as fils. */
export const countTotal = (c: Counts): Fils =>
  Object.entries(c).reduce((a, [k, n]) => a + Number(k) * n, 0);
