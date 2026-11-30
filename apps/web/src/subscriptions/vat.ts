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
import type { Fils, PlanTax } from "./model";

/**
 * VAT for a subscription net amount, from the same engine rule pack that
 * Sales invoicing uses (the existing tax setup): never typed, rounded once
 * per document. This module does not import Sales; it calls the engine.
 */
const TREATMENT: Record<PlanTax, DecidedTreatment> = {
  SR: "standard", ZR: "zero", EX: "exempt" };

export interface Vat { net: Fils; vat: Fils; total: Fils }

export function vatOf(net: Fils, code: PlanTax, date: string): Vat {
  if (!isValidIsoDate(date) || !Number.isSafeInteger(net) || net < 0) {
    return { net, vat: 0, total: net };
  }
  try {
    const r = computeDocumentVat([{ id: "l", net: ledgerFils(BigInt(net)),
      treatment: TREATMENT[code] }], vatRatesOn(date));
    const vat = Number(r.lines[0]?.vat ?? 0n);
    return { net, vat, total: net + vat };
  } catch {
    return { net, vat: 0, total: net };
  }
}

export interface RateSource { bps: number; status: RuleStatus;
  note: string; url: string; pack: string }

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
