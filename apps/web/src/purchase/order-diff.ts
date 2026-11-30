import type { OrderLine, OrderTerms } from "./model";

/**
 * What changed between two versions of an order, as plain facts the
 * page puts in words: lines added, removed, a quantity, a price, a tax
 * code or an account changed, and which terms changed. Lines are
 * matched by their id (a revision keeps a line's id).
 */
export type DiffItem =
  | { kind: "added"; description: string }
  | { kind: "removed"; description: string }
  | { kind: "qty"; description: string }
  | { kind: "price"; description: string }
  | { kind: "tax"; description: string }
  | { kind: "account"; description: string }
  | { kind: "text"; description: string }
  | { kind: "term"; term: keyof OrderTerms };

const TERMS: (keyof OrderTerms)[] = ["payDays", "deliveryDate",
  "deliverTo", "notes"];

export function diffOf(was: { lines: readonly OrderLine[];
  terms: OrderTerms }, now: { lines: readonly OrderLine[];
  terms: OrderTerms }): DiffItem[] {
  const out: DiffItem[] = [];
  for (const l of now.lines) {
    const o = was.lines.find((x) => x.id === l.id);
    if (o === undefined) {
      out.push({ kind: "added", description: l.description });
      continue;
    }
    if (o.description !== l.description) {
      out.push({ kind: "text", description: l.description });
    }
    if (o.qtyMilli !== l.qtyMilli) {
      out.push({ kind: "qty", description: l.description });
    }
    if (o.unitFils !== l.unitFils) {
      out.push({ kind: "price", description: l.description });
    }
    if (o.taxCode !== l.taxCode) {
      out.push({ kind: "tax", description: l.description });
    }
    if (o.account !== l.account) {
      out.push({ kind: "account", description: l.description });
    }
  }
  for (const o of was.lines) {
    if (!now.lines.some((x) => x.id === o.id)) {
      out.push({ kind: "removed", description: o.description });
    }
  }
  for (const t of TERMS) {
    if (was.terms[t] !== now.terms[t]) out.push({ kind: "term", term: t });
  }
  return out;
}
