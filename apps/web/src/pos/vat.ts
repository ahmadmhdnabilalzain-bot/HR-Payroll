import {
  computeDocumentVat,
  isValidIsoDate,
  ledgerFils,
  requireParam,
  selectPack,
  VAT_PACKS,
  vatRatesOn,
  type DecidedTreatment,
  type RuleStatus,
} from "@payroll/engine";
import type { Fils, TaxCode } from "./model";

/**
 * The till's arithmetic, pure and integer only. The VAT rate is never
 * typed here: it is the engine's standard rate on the sale's date, the
 * same call sales invoicing makes (sales/vat.ts), so one rule pack feeds
 * both.
 *
 * THE ONE ROUNDING RULE (tested in pos-money.test.ts):
 * 1. A percentage discount is rounded to the nearest fils, halves up.
 * 2. A whole-sale discount is shared to the lines in proportion to what
 *    they cost after their own discount, by largest remainder (ties to
 *    the earlier line), so the shares add to it exactly.
 * 3. VAT is rounded once per sale to the nearest fils by the engine and
 *    shared to the lines by largest remainder, so lines add to the sale.
 * 4. A refund of part of a line takes its share of the line's net and
 *    VAT, rounded half up; the refund that returns the last unit takes
 *    what is left, so refunds never add to more than the sale.
 */
const TREATMENT: Record<TaxCode, DecidedTreatment> = {
  SR: "standard", ZR: "zero", EX: "exempt", OOS: "out-of-scope" };

/** n x num / den rounded to the nearest, halves up. Integers only. */
export function mulDiv(n: number, num: number, den: number): number {
  return Math.floor((2 * n * num + den) / (2 * den));
}

/** Share `total` by weights, largest remainder, ties to the earlier. */
export function splitBy(total: number, weights: readonly number[])
  : number[] {
  const sum = weights.reduce((a, w) => a + w, 0);
  if (sum === 0 || total === 0) return weights.map(() => 0);
  const base = weights.map((w) => Math.floor(total * w / sum));
  const rest = weights.map((w, i) => ({ i,
    r: total * w - base[i]! * sum }));
  let left = total - base.reduce((a, b) => a + b, 0);
  rest.sort((a, b) => b.r - a.r || a.i - b.i);
  for (const x of rest) {
    if (left <= 0) break;
    base[x.i] = base[x.i]! + 1;
    left -= 1;
  }
  return base;
}

export interface PriceIn { qty: number; unitPrice: Fils; vat: TaxCode;
  linePct: number }
export interface PricedLine { gross0: Fils; lineDisc: Fils;
  saleDisc: Fils; net: Fils; vat: Fils }
export interface Priced {
  lines: PricedLine[];
  subtotal: Fils;
  lineDisc: Fils;
  saleDisc: Fils;
  net: Fils;
  vat: Fils;
  total: Fils;
}

export function priceSale(lines: readonly PriceIn[], salePct: number,
  date: string): Priced {
  const gross0 = lines.map((l) => l.qty * l.unitPrice);
  const lineDisc = lines.map((l, i) => mulDiv(gross0[i]!, l.linePct, 100));
  const after = gross0.map((g, i) => g - lineDisc[i]!);
  const sumAfter = after.reduce((a, b) => a + b, 0);
  const saleDisc = mulDiv(sumAfter, salePct, 100);
  const shares = splitBy(saleDisc, after);
  const net = after.map((a, i) => a - shares[i]!);
  const vats = vatsOf(lines, net, date);
  const out = lines.map((_, i): PricedLine => ({ gross0: gross0[i]!,
    lineDisc: lineDisc[i]!, saleDisc: shares[i]!, net: net[i]!,
    vat: vats[i]! }));
  const sum = (f: (l: PricedLine) => number): number =>
    out.reduce((a, l) => a + f(l), 0);
  const nt = sum((l) => l.net);
  const vt = sum((l) => l.vat);
  return { lines: out, subtotal: sum((l) => l.gross0),
    lineDisc: sum((l) => l.lineDisc), saleDisc, net: nt, vat: vt,
    total: nt + vt };
}

/** VAT per line, by the engine; zeros when the date is not a date. */
function vatsOf(lines: readonly PriceIn[], net: readonly number[],
  date: string): number[] {
  const zero = lines.map(() => 0);
  if (!isValidIsoDate(date) || lines.length === 0) return zero;
  try {
    const r = computeDocumentVat(lines.map((l, i) => ({ id: `l${i}`,
      net: ledgerFils(BigInt(net[i]!)), treatment: TREATMENT[l.vat] })),
    vatRatesOn(date));
    return r.lines.map((x) => Number(x.vat));
  } catch {
    return zero;
  }
}

/**
 * What refunding `qty` more units of a line gives back. `done` is what
 * earlier refunds of this line already took (units, net, VAT).
 */
export function refundShare(line: { qty: number; net: Fils; vat: Fils },
  done: { qty: number; net: Fils; vat: Fils }, qty: number)
  : { net: Fils; vat: Fils } {
  if (done.qty + qty >= line.qty) {
    return { net: line.net - done.net, vat: line.vat - done.vat };
  }
  // Never more than what is left of the line (rounding on small lines).
  return { net: Math.min(mulDiv(line.net, qty, line.qty),
    line.net - done.net),
  vat: Math.min(mulDiv(line.vat, qty, line.qty), line.vat - done.vat) };
}

/** The rate the engine used, and where the rule pack says it is from. */
export interface RateSource {
  bps: number;
  status: RuleStatus;
  note: string;
  url: string;
  pack: string;
}

export function rateSource(date: string): RateSource | null {
  if (!isValidIsoDate(date)) return null;
  try {
    const pack = selectPack(VAT_PACKS, date);
    const p = requireParam(pack, "standardRateBps");
    return { bps: Number(p.value), status: p.status,
      note: p.source?.note ?? "", url: p.source?.url ?? "",
      pack: `${p.packId} ${p.packVersion}` };
  } catch {
    return null;
  }
}

/** "5%" from 500 basis points. */
export const pct = (bps: number): string => `${bps / 100}%`;
