import type { MonthCount } from "@payroll/engine";

export interface OverdueRow {
  type: "invoice" | "credit-note";
  issueBy: string | null;
  status: string;
  /** Dubai date the provider accepted it, else null. */
  acceptedOn: string | null;
}

/**
 * Pure: product invoices not accepted by their issue-by date (never
 * accepted, or accepted later: review M7), per month of that date.
 * A draft never sent counts as long as it stays a draft (there is no
 * draft cancel; corrections are credit notes).
 */
export function overdueCounts(rows: readonly OverdueRow[], asOf: string)
  : MonthCount[] {
  const by = new Map<string, MonthCount>();
  for (const r of rows) {
    if (r.issueBy === null || r.issueBy >= asOf) continue;
    if (r.status === "accepted" && r.acceptedOn !== null &&
      r.acceptedOn <= r.issueBy) continue;
    const month = r.issueBy.slice(0, 7);
    const c = by.get(month) ?? { month, invoices: 0, creditNotes: 0 };
    if (r.type === "invoice") c.invoices += 1;
    else c.creditNotes += 1;
    by.set(month, c);
  }
  return [...by.values()].sort((a, b) => a.month < b.month ? -1 : 1);
}
