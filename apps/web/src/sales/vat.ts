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
import type { DocLine, Fils, TaxCode } from "./model";
import { isFils } from "./model";

/**
 * Sales arithmetic, pure. A line's net is its quantity times its unit
 * price (integers). VAT is never typed: the engine works it out from
 * the rule pack's standard rate on the document's date, rounds once per
 * document and shares it to the lines by largest remainder, so the lines
 * add to the document exactly. The total is net plus VAT, nothing else.
 */
const TREATMENT: Record<TaxCode, DecidedTreatment> = {
  SR: "standard", ZR: "zero", EX: "exempt", OOS: "out-of-scope" };

export const lineNet = (l: Pick<DocLine, "qty" | "unitPrice">): Fils =>
  l.qty * l.unitPrice;

export const docNet = (lines: readonly DocLine[]): Fils =>
  lines.reduce((a, l) => a + lineNet(l), 0);

/** Each line's VAT by id; empty when the date is not a date. */
export function lineVats(lines: readonly DocLine[], date: string)
  : Record<string, Fils> {
  const out: Record<string, Fils> = {};
  if (!isValidIsoDate(date)) return out;
  const live = lines.filter((l) => isFils(lineNet(l)));
  try {
    const r = computeDocumentVat(live.map((l) => ({ id: l.id,
      net: ledgerFils(BigInt(lineNet(l))), treatment: TREATMENT[l.taxCode] })),
    vatRatesOn(date));
    for (const x of r.lines) out[x.id] = Number(x.vat);
  } catch {
    return {};
  }
  return out;
}

export interface Totals {
  net: Fils;
  vat: Fils;
  total: Fils;
  /** VAT per line id. */
  byLine: Record<string, Fils>;
}

export function totalsOf(lines: readonly DocLine[], date: string): Totals {
  const byLine = lineVats(lines, date);
  const net = docNet(lines);
  const vat = Object.values(byLine).reduce((a, n) => a + n, 0);
  return { net, vat, total: net + vat, byLine };
}

/** The rate the engine used, and where the rule pack says it is from. */
export interface RateSource {
  /** Basis points: 500 is 5 per cent. */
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
export const pct = (bps: number): string =>
  `${bps / 100}%`;
