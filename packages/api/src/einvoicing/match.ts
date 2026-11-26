import type { MatchSuggestion } from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import { toMoney } from "../db/money";

/** Product defaults, not law (Ruling 28). */
export const MATCH_GROSS_TOLERANCE_FILS = 100n;
export const MATCH_DATE_WINDOW_DAYS = 7;
const MAX_SUGGESTIONS = 10;
const DAY_MS = 86_400_000;

export interface MatchInvoice {
  supplierTrn: string | null;
  supplierName: string;
  number: string;
  net: Fils;
  vat: Fils;
  issueDate: string;
}

export interface MatchDoc {
  id: string;
  counterpartyTrn: string | null;
  counterpartyName: string;
  documentNumber: string;
  net: Fils;
  vat: Fils;
  taxDate: string;
  status: "active" | "voided";
  direction: "sale" | "purchase";
}

type Diff = MatchSuggestion["differences"][number];

const days = (a: string, b: string) =>
  Math.abs(Date.parse(a) - Date.parse(b)) / DAY_MS;
const abs = (x: bigint) => (x < 0n ? -x : x);

function differences(inv: MatchInvoice, d: MatchDoc): Diff[] {
  const out: Diff[] = [];
  if (inv.net !== d.net) out.push("NET_DIFFERS");
  if (inv.vat !== d.vat) out.push("VAT_DIFFERS");
  if (inv.issueDate !== d.taxDate) out.push("DATE_DIFFERS");
  if (inv.supplierTrn !== null && d.counterpartyTrn !== null &&
    inv.supplierTrn !== d.counterpartyTrn) out.push("TRN_DIFFERS");
  return out;
}

function rankOf(inv: MatchInvoice, d: MatchDoc)
  : "exact" | "likely" | null {
  const bothTrn = inv.supplierTrn !== null && d.counterpartyTrn !== null;
  const trnSame = bothTrn && inv.supplierTrn === d.counterpartyTrn;
  const nameSame = inv.supplierName.trim().toLowerCase() ===
    d.counterpartyName.trim().toLowerCase();
  if ((trnSame || (!bothTrn && nameSame)) &&
    inv.number === d.documentNumber) return "exact";
  const party = trnSame || nameSame;
  const gross = abs((inv.net + inv.vat) - (d.net + d.vat));
  return party && gross <= MATCH_GROSS_TOLERANCE_FILS &&
    days(inv.issueDate, d.taxDate) <= MATCH_DATE_WINDOW_DAYS
    ? "likely" : null;
}

/**
 * Pure: active purchases a received invoice may be. Exact first, then
 * by date distance, then id; at most ten. Never applied by itself.
 */
export function suggestMatches(inv: MatchInvoice,
  docs: readonly MatchDoc[]): MatchSuggestion[] {
  const out: (MatchSuggestion & { dist: number; id: string })[] = [];
  for (const d of docs) {
    if (d.status !== "active" || d.direction !== "purchase") continue;
    const rank = rankOf(inv, d);
    if (rank === null) continue;
    out.push({ vatDocumentId: d.id, documentNumber: d.documentNumber,
      counterpartyName: d.counterpartyName, net: toMoney(fils(d.net)),
      vat: toMoney(fils(d.vat)), taxDate: d.taxDate, rank,
      differences: differences(inv, d), dist: days(inv.issueDate, d.taxDate),
      id: d.id });
  }
  out.sort((a, b) => (a.rank === b.rank ? 0 : a.rank === "exact" ? -1 : 1)
    || a.dist - b.dist || (a.id < b.id ? -1 : 1));
  return out.slice(0, MAX_SUGGESTIONS).map(({ dist: _d, id: _i, ...s }) =>
    s);
}
