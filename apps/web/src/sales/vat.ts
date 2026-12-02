import {
  computeDocumentVat,
  EngineError,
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

/** The line fields the VAT engine needs. */
export type VatInput = Pick<DocLine, "id" | "qty" | "unitPrice" | "taxCode">;

export interface LineVats {
  /** VAT per line id. Empty when `ok` is false. */
  byLine: Record<string, Fils>;
  /** False when the VAT cannot be worked out: the date is not a date,
   * a net is not whole fils, or no rule pack covers the date. */
  ok: boolean;
}

/**
 * The engine's VAT for each line. A failure is reported as `ok: false`,
 * never as a zero VAT: a missing rule must stop the document (see
 * rules.ts `whyNotDoc`), not post it without its output VAT. Only the
 * engine's own errors become `ok: false`; any other error is a bug and
 * is thrown on.
 */
export function lineVatsOf(lines: readonly VatInput[], date: string)
  : LineVats {
  const fail: LineVats = { byLine: {}, ok: false };
  if (!isValidIsoDate(date) || !lines.every((l) => isFils(lineNet(l)))) {
    return fail;
  }
  try {
    const r = computeDocumentVat(lines.map((l) => ({ id: l.id,
      net: ledgerFils(BigInt(lineNet(l))), treatment: TREATMENT[l.taxCode] })),
    vatRatesOn(date));
    const byLine: Record<string, Fils> = {};
    for (const x of r.lines) byLine[x.id] = Number(x.vat);
    return { byLine, ok: true };
  } catch (e) {
    if (e instanceof EngineError) return fail;
    throw e;
  }
}

/** Each line's VAT by id; empty when the VAT cannot be worked out. */
export function lineVats(lines: readonly DocLine[], date: string)
  : Record<string, Fils> {
  return lineVatsOf(lines, date).byLine;
}

export interface Totals {
  net: Fils;
  vat: Fils;
  total: Fils;
  /** VAT per line id. */
  byLine: Record<string, Fils>;
  /** False when the VAT could not be worked out: the screens say so and
   * the document cannot be saved, sent or signed off. */
  vatOk: boolean;
}

export function totalsOf(lines: readonly DocLine[], date: string): Totals {
  const v = lineVatsOf(lines, date);
  const net = docNet(lines);
  const vat = Object.values(v.byLine).reduce((a, n) => a + n, 0);
  return { net, vat, total: net + vat, byLine: v.byLine, vatOk: v.ok };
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
