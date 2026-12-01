import { useOptionalDemo } from "../demo/state";
import { parseCsv, rawCsv } from "../lib/csv";
import { MONEY_MASK, maskMoney } from "./maskText";

/** What an amount reads as, and the text fallback (ui/maskText.ts). */
export { MONEY_MASK, maskMoney };

/** A node shown as text: strings are masked, elements pass through
 * (<Money/> masks itself). */
export function maskNode<T>(mask: (t: string) => string, v: T): T | string {
  return typeof v === "string" ? mask(v) : v;
}

/**
 * Text that may hold an amount (a sentence from the data, a table
 * cell), masked like <Money/> while amounts are hidden. Use it
 * wherever an amount reaches the screen as plain text.
 */
export function useMaskText(): (text: string) => string {
  const state = useOptionalDemo()?.state;
  const hide = state !== undefined && amountsHidden(state);
  return (text) => hide ? maskMoney(text) : text;
}

/** Amounts are hidden, or the viewer is the IT manager, who sees no
 * one's pay (roles page: "sees no salaries"), or the viewer is a support
 * seat: support sees money masked whatever the Hide amounts switch says
 * (security review, B2). */
export function amountsHidden(s: { hideAmounts: boolean; role: string;
  supportId?: string | null }): boolean {
  return s.hideAmounts || s.role === "it" ||
    (s.supportId !== undefined && s.supportId !== null);
}

/**
 * A CSV with whole columns blanked out (by header), for a viewer who
 * may not read them; the values become "masked". The file is read as
 * CSV (quoted commas and quotes stay inside their cell) and written
 * back the same way, so a value like "25,300.00" in quotes cannot move
 * the columns. A header that is not in the file masks nothing.
 */
export function maskCsvColumns(csv: string, headers: readonly string[])
  : string {
  const [head = [], ...rows] = parseCsv(csv);
  const cols = new Set(head.flatMap((h, i) =>
    headers.includes(h.trim()) ? [i] : []));
  const out = rows.map((r) => r.length === 1 && r[0] === "" ? r
    : r.map((v, i) => cols.has(i) ? "masked" : v));
  return rawCsv([head, ...out]);
}
