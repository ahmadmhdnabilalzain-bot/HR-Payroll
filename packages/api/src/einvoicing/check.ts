import {
  EInvoiceCanonical,
  MONEY_MAX_FILS,
  type EInvoiceDraft,
  type EInvoiceLine,
  type VatTreatment,
} from "@payroll/contract";
import { checkDocumentVat, fils, parseAed, tinFromTrn } from
  "@payroll/engine";
import { toMoney } from "../db/money";

/** quantity (up to 3 decimals) x unit price, rounded half up to fils. */
export function lineNet(quantity: string, unitPrice: string): bigint {
  const [whole, frac = ""] = quantity.split(".");
  const milli = BigInt(whole!) * 1000n + BigInt(frac.padEnd(3, "0"));
  return (milli * parseAed(unitPrice) + 500n) / 1000n;
}

function lineProblems(l: EInvoiceLine, i: number, treatment: VatTreatment,
  onDate: string): string[] {
  const out: string[] = [];
  if (lineNet(l.quantity, l.unitPrice) !== parseAed(l.net)) {
    out.push(`LINE_NET_MISMATCH:${i}`);
  }
  const vat = checkDocumentVat({ treatment: l.treatment,
    net: parseAed(l.net), vat: parseAed(l.vat) }, onDate);
  if (vat.some((f) => f.severity === "error")) out.push(`LINE_VAT:${i}`);
  if (l.treatment !== treatment) out.push(`LINE_TREATMENT_MISMATCH:${i}`);
  return out;
}

/**
 * Line checks of a received invoice against its first line's
 * treatment (review M6); a date no VAT pack covers is noted, never
 * thrown, so one invoice cannot stop a sync.
 */
export function receivedLineProblems(d: EInvoiceCanonical): string[] {
  try {
    const treatment = d.lines[0]!.treatment;
    return d.lines.flatMap((l, i) => lineProblems(l, i, treatment,
      d.transactionDate));
  } catch {
    return ["LINE_CHECK_NOT_POSSIBLE"];
  }
}

/** Net, VAT and gross summed over the lines (never entered). */
export function totalsOf(lines: readonly EInvoiceLine[]) {
  const net = lines.reduce((n, l) => n + parseAed(l.net), 0n);
  const vat = lines.reduce((n, l) => n + parseAed(l.vat), 0n);
  return { net, vat, gross: net + vat };
}

export function totalsMoney(lines: readonly EInvoiceLine[]) {
  const t = totalsOf(lines);
  return { net: toMoney(fils(t.net)), vat: toMoney(fils(t.vat)),
    gross: toMoney(fils(t.gross)) };
}

/**
 * Pure checks of a draft against its category's treatment: one
 * invoice is one ledger document in one VAT 201 box, so every line
 * carries that treatment. A UAE buyer needs a TRN (Ruling 26).
 */
export function checkEinvoiceDraft(d: EInvoiceDraft,
  treatment: VatTreatment): string[] {
  const out = d.lines.flatMap((l, i) => lineProblems(l, i, treatment,
    d.transactionDate));
  if (d.buyer.address.country === "AE" && d.buyer.trn === null) {
    out.push("BUYER_TRN_REQUIRED");
  }
  if (totalsOf(d.lines).gross > MONEY_MAX_FILS) out.push("TOTAL_TOO_LARGE");
  return out;
}

export type Parsed = { ok: true; doc: EInvoiceCanonical } |
  { ok: false; codes: string[] } | { ok: "foreign" };

function size(payload: unknown): number | null {
  try {
    const text = JSON.stringify(payload);
    return text === undefined ? null : Buffer.byteLength(text);
  } catch {
    return null;
  }
}

function foreign(doc: EInvoiceCanonical, ownTins: readonly string[])
  : boolean {
  return doc.buyer.trn === null ||
    !ownTins.includes(tinFromTrn(doc.buyer.trn));
}

/**
 * Untrusted received content: size first, then the strict schema,
 * then whether it is ours, then its totals. Codes carry only zod issue
 * codes and schema paths, never the sender's text. Never throws.
 */
export function parseInbound(payload: unknown, maxBytes: number,
  ownTin: string | readonly string[]): Parsed {
  const tins = typeof ownTin === "string" ? [ownTin] : ownTin;
  const n = size(payload);
  if (n === null) return { ok: false, codes: ["INBOUND_NOT_JSON"] };
  if (n > maxBytes) return { ok: false, codes: ["INBOUND_TOO_LARGE"] };
  const r = EInvoiceCanonical.safeParse(payload);
  if (!r.success) {
    return { ok: false, codes: r.error.issues.slice(0, 20).map((i) =>
      `${i.code}:${i.path.map(String).join(".")}`) };
  }
  if (foreign(r.data, tins)) return { ok: "foreign" };
  const t = totalsOf(r.data.lines);
  const given = r.data.totals;
  if (t.net !== parseAed(given.net) || t.vat !== parseAed(given.vat) ||
    t.gross !== parseAed(given.gross)) {
    return { ok: false, codes: ["TOTALS_MISMATCH"] };
  }
  return { ok: true, doc: r.data };
}
