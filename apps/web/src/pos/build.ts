import {
  padNo,
  type Payment,
  type Product,
  type Sale,
  type SaleLine,
} from "./model";
import { priceSale } from "./vat";

/** What a cart line says: a product, units, and a line discount. */
export interface CartLineIn {
  productId: string;
  qty: number;
  linePct: number;
  /** The sign-off that lets a discount above the limit stand. */
  signoffId?: string;
}

export interface BuildIn {
  id: string;
  till: string;
  shiftId: string;
  date: string;
  cashier: string;
  /** Per till, one more than the sales that till already holds. */
  seq: number;
  lines: readonly CartLineIn[];
  salePct: number;
  discReason: string;
  signoffs: string[];
  sync: Sale["sync"];
}

/** The priced lines of a cart, in the order given. */
export function priceCart(products: ReadonlyMap<string, Product>,
  lines: readonly CartLineIn[], salePct: number, date: string) {
  const ps = lines.map((l) => products.get(l.productId)!);
  return { ps, priced: priceSale(lines.map((l, i) => ({ qty: l.qty,
    unitPrice: ps[i]!.unitPrice, vat: ps[i]!.vat, linePct: l.linePct })),
  salePct, date) };
}

/**
 * A sale as it is kept: every figure worked out once, now, and never
 * re-priced (a price edit later does not move an old receipt). The
 * payments are given already settled; they must add to the total.
 */
export function buildSale(b: BuildIn,
  products: ReadonlyMap<string, Product>, pay: (total: number) => Payment[])
  : Sale {
  const { ps, priced } = priceCart(products, b.lines, b.salePct, b.date);
  const lines = b.lines.map((l, i): SaleLine => {
    const p = ps[i]!;
    const x = priced.lines[i]!;
    return { id: `${b.id}-l${i + 1}`, productId: p.id, sku: p.sku,
      name: p.name, nameAr: p.nameAr, qty: l.qty, unitPrice: p.unitPrice,
      vatCode: p.vat, stockCode: p.stockCode, linePct: l.linePct,
      gross0: x.gross0, lineDisc: x.lineDisc, saleDisc: x.saleDisc,
      net: x.net, vat: x.vat };
  });
  return { id: b.id, number: `${b.till}-${padNo(b.seq)}`, till: b.till,
    shiftId: b.shiftId, date: b.date, cashier: b.cashier, lines,
    salePct: b.salePct, discReason: b.discReason, signoffs: b.signoffs,
    subtotal: priced.subtotal, lineDisc: priced.lineDisc,
    saleDisc: priced.saleDisc, net: priced.net, vat: priced.vat,
    total: priced.total, payments: pay(priced.total), sync: b.sync,
    void: null };
}
