import type { BiFeed } from "@payroll/contract";
import { toCsv } from "../http/csv";
import type { FeedPlan } from "./plan";
import type { BiCell } from "./types";

type Rows = readonly (readonly BiCell[])[];

/** The page of rows, only the planned columns. */
export function pageOf(plan: FeedPlan, all: Rows)
  : { rows: BiCell[][]; next: string | null } {
  const end = plan.offset + plan.limit;
  const rows = all.slice(plan.offset, end)
    .map((r) => plan.keep.map((i) => r[i] ?? null));
  return { rows, next: end < all.length ? String(end) : null };
}

/** The JSON envelope. */
export function feedJson(plan: FeedPlan, all: Rows, at: string): BiFeed {
  const { rows, next } = pageOf(plan, all);
  return { dataset: plan.dataset.id, generatedAt: at,
    columns: plan.columns.map((c) => ({ id: c.id, kind: c.kind })),
    rows, maskedColumns: plan.masked, rowCount: rows.length,
    nextCursor: next };
}

/** CSV through the server writer (formula guard, BOM, CRLF). */
export function feedCsv(plan: FeedPlan, all: Rows): string {
  const { rows } = pageOf(plan, all);
  return toCsv(null, plan.columns.map((c) => c.id),
    rows.map((r) => r.map((v) => (v === null ? "" : String(v)))));
}
