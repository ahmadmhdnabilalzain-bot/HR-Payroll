import type { Receipt, StatementLine, World } from "./model";
import { receiptTotal } from "./world";

/**
 * Which account statement lines confirm which receipt. A line confirms
 * a receipt when its amount is the receipt's total AND its text carries
 * the receipt's own reference (letters and digits, at least three). A
 * line is used once, oldest receipt first. Nothing is ever matched by
 * an amount alone.
 */
export interface SalesMatch {
  matched: { receiptId: string; lineId: string }[];
  /** Receipts with no statement line yet. */
  notOnStatement: Receipt[];
  /** Statement lines no receipt explains. */
  unexplained: StatementLine[];
}

export const alnum = (t: string): string =>
  t.toLowerCase().replace(/[^a-z0-9]/g, "");

/** A reference long enough to match on. */
export const matchable = (ref: string): boolean => alnum(ref).length >= 3;

export function matchStatement(w: Pick<World, "receipts" | "statement">)
  : SalesMatch {
  const used = new Set<string>();
  const matched: SalesMatch["matched"] = [];
  const notOn: Receipt[] = [];
  for (const r of w.receipts) {
    const total = receiptTotal(r);
    const ref = alnum(r.reference);
    const hit = !matchable(r.reference) ? undefined : w.statement.find((l) =>
      !used.has(l.id) && l.amount === total && alnum(l.text).includes(ref));
    if (hit === undefined) {
      notOn.push(r);
      continue;
    }
    used.add(hit.id);
    matched.push({ receiptId: r.id, lineId: hit.id });
  }
  return { matched, notOnStatement: notOn,
    unexplained: w.statement.filter((l) => !used.has(l.id)) };
}

export const confirmed = (m: SalesMatch, receiptId: string): boolean =>
  m.matched.some((x) => x.receiptId === receiptId);
