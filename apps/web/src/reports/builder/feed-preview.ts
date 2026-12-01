import { fils } from "@payroll/engine";
import { randomHex } from "../../lib/secrets";
import { filsDecimal, cellText } from "../../lib/csv";
import { runReport } from "./engine";
import type {
  BuilderDataset, DatasetCtx, OutCell, ReportDef, Viewer,
} from "./types";

/** Rows shown in the page preview (a download holds every row). */
export const PREVIEW_ROWS = 8;
/** The server's cap on one page of a feed. */
export const FEED_PAGE_MAX = 5000;

export interface FeedText {
  csv: string;
  json: string;
  /** Rows in this page. */
  rows: number;
  /** Rows the dataset holds. */
  total: number;
  /** Pay columns left out of the feed. */
  payLeft: string[];
  /** Columns shown as the mask for this viewer. */
  masked: string[];
}

const plain = (c: OutCell): string | number =>
  typeof c === "object" ? filsDecimal(fils(c.fils)) : c;

/**
 * The feed of one dataset for one viewer, as the endpoint answers it:
 * every pay column is left out (the demo token never has the pay
 * scope), money is the mask while amounts are hidden or for IT, and
 * CSV cells are formula-guarded (lib/csv, the server's rule).
 */
export function feedText(ds: BuilderDataset, ctx: DatasetCtx, v: Viewer,
  asOf: string, limit: number): FeedText {
  const payLeft = ds.columns.filter((c) => c.pay === true).map((c) => c.id);
  const def: ReportDef = { dataset: ds.id, filters: [], groupBy: null,
    aggs: {}, sort: null, totals: false,
    columns: ds.columns.filter((c) => c.pay !== true).map((c) => c.id) };
  const r = runReport(def, ds, ctx, v);
  const page = r.rows.slice(0, Math.min(limit, FEED_PAGE_MAX));
  const masked = r.columns.filter((c) => c.masked).map((c) => c.id);
  const csv = [r.columns.map((c) => c.id), ...page.map((row) => row.map(
    (c) => plain(c)))].map((row) => row.map((c) => cellText(c)).join(","))
    .join("\r\n") + "\r\n";
  const json = JSON.stringify({ dataset: ds.id,
    generatedAt: `${asOf}T00:00:00.000Z`,
    columns: r.columns.map((c) => ({ id: c.id, kind: c.kind })),
    rows: page.map((row) => row.map(plain)),
    maskedColumns: [...payLeft, ...masked], rowCount: page.length,
    nextCursor: page.length < r.rows.length ? String(page.length) : null },
  null, 2);
  return { csv, json, rows: page.length, total: r.rows.length, payLeft,
    masked };
}

/** A new feed secret: 32 random bytes from the CSPRNG. Shown once. */
export function newFeedSecret(): string {
  return `hrk_demo_${randomHex(32)}`;
}
