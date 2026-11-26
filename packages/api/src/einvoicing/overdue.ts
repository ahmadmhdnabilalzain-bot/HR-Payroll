import type { MonthCount } from "@payroll/engine";

export interface OverdueRow {
  type: "invoice" | "credit-note";
  issueBy: string | null;
  status: string;
}

/**
 * Pure: product invoices not accepted by their issue-by date, per
 * month of that date (the missing-document fine exposure counts).
 */
export function overdueCounts(rows: readonly OverdueRow[], asOf: string)
  : MonthCount[] {
  const by = new Map<string, MonthCount>();
  for (const r of rows) {
    if (r.status === "accepted" || r.issueBy === null) continue;
    if (r.issueBy >= asOf) continue;
    const month = r.issueBy.slice(0, 7);
    const c = by.get(month) ?? { month, invoices: 0, creditNotes: 0 };
    if (r.type === "invoice") c.invoices += 1;
    else c.creditNotes += 1;
    by.set(month, c);
  }
  return [...by.values()].sort((a, b) => a.month < b.month ? -1 : 1);
}
