import { big, divRound, toSafe } from "./money";
import { addDays } from "./dates";

export interface QuoteLineIn {
  id: string;
  qtyMilli: number;
  unit: number;
  discountBp: number;
}

export interface QuoteLineOut {
  id: string;
  gross: number;
  discount: number;
  net: number;
}

export interface QuoteTotals {
  lines: QuoteLineOut[];
  subtotal: number;
  discount: number;
  net: number;
  vat: number;
  total: number;
}

export type SignRole = "sales_manager" | "gm";

/**
 * Totals of a quote. Per line: gross, discount and net rounded half up;
 * VAT is worked ONCE on the sum of the nets. Throws RangeError if unsafe.
 */
export function quoteTotals(
  lines: readonly QuoteLineIn[],
  vatPercent: number,
): QuoteTotals {
  let subtotal = 0n;
  let discount = 0n;
  const out: QuoteLineOut[] = lines.map((l) => {
    const gross = divRound(big(l.qtyMilli, "qty") * big(l.unit, "unit"), 1000n);
    const disc = divRound(gross * big(l.discountBp, "discount"), 10000n);
    subtotal += gross;
    discount += disc;
    return {
      id: l.id,
      gross: toSafe(gross),
      discount: toSafe(disc),
      net: toSafe(gross - disc),
    };
  });
  const net = subtotal - discount;
  const vat = divRound(net * big(vatPercent, "vat"), 100n);
  return {
    lines: out,
    subtotal: toSafe(subtotal),
    discount: toSafe(discount),
    net: toSafe(net),
    vat: toSafe(vat),
    total: toSafe(net + vat),
  };
}

/** Sign-off role a total needs: highest tier with minTotal <= total. */
export function quoteRoute(
  total: number,
  tiers: readonly { minTotal: number; role: SignRole }[],
): SignRole | null {
  let best: { minTotal: number; role: SignRole } | null = null;
  for (const t of tiers) {
    if (t.minTotal <= total && (best === null || t.minTotal > best.minTotal)) {
      best = t;
    }
  }
  return best === null ? null : best.role;
}

export interface SignOffInput {
  needs: SignRole | null;
  maker: string;
  signer: string;
  signerRole: "manager" | "rep" | "read" | "none";
  signerIsGm: boolean;
}

export type SignOffResult =
  | { ok: true }
  | { ok: false; why: "own" | "role" | "none" };

/** Whether this signer may sign off: never the maker, role must fit. */
export function signOffCheck(i: SignOffInput): SignOffResult {
  if (i.maker === i.signer) return { ok: false, why: "own" };
  if (i.signerRole === "none") return { ok: false, why: "none" };
  if (i.needs === "gm") {
    return i.signerIsGm ? { ok: true } : { ok: false, why: "role" };
  }
  return i.signerRole === "manager" || i.signerIsGm
    ? { ok: true }
    : { ok: false, why: "role" };
}

/** Last day a quote is valid: issue day plus the validity in days. */
export function quoteValidUntil(day: string, validityDays: number): string {
  return addDays(day, validityDays);
}
