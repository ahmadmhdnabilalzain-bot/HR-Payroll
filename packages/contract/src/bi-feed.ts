import { z } from "zod";
import { listOf, Timestamp } from "./primitives";

/**
 * REP-020: the read-only data feed for BI tools and spreadsheets.
 *
 * Rules (the contract, in words):
 * - Read only. Two GET routes; nothing here writes.
 * - One token per client (an API key) with a dataset allow-list: a
 *   dataset not on the list is refused.
 * - Scope `bi:read` reads a feed. A column that holds one person's pay
 *   is NEVER in a feed unless the token's creator is HR or the General
 *   manager AND the token carries the explicit scope `bi:pay`. The IT
 *   seat never reads pay: its tokens are refused.
 * - CSV cells are formula-guarded (a leading apostrophe), as every
 *   other CSV the product writes.
 * - Rate limited as every API key is (per key, per minute).
 * - No vendor connector is claimed: any tool that reads CSV or JSON
 *   over HTTPS with a bearer header can use it.
 *
 * Refusals reuse existing codes; `detail.reason` is one of
 * `BI_REFUSALS`: unknown dataset (NOT_FOUND), dataset off the
 * allow-list, pay scope missing (SCOPE_MISSING), IT seat (FORBIDDEN).
 */
export const BI_FEED_LIMIT_DEFAULT = 1000;
export const BI_FEED_LIMIT_MAX = 5000;
export const BI_SCOPE = "bi:read";
export const BI_PAY_SCOPE = "bi:pay";
export const BI_REFUSALS = ["unknown-dataset", "dataset-not-allowed",
  "pay-scope-required", "creator-role-refused", "it-seat-refused"] as const;
export const BiRefusal = z.enum(BI_REFUSALS);
export type BiRefusal = z.infer<typeof BiRefusal>;

export const BiDatasetId = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
export const BiColumnKind = z.enum(["text", "number", "money", "date",
  "enum"]);
export type BiColumnKind = z.infer<typeof BiColumnKind>;
const Words = z.object({ en: z.string().min(1).max(120),
  ar: z.string().min(1).max(120) });

export const BiColumn = z.object({
  id: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/),
  label: Words,
  kind: BiColumnKind,
  /** One person's pay: only with `bi:pay` and an HR or GM creator. */
  pay: z.boolean(),
});
export type BiColumn = z.infer<typeof BiColumn>;

export const BiDataset = z.object({
  id: BiDatasetId,
  label: Words,
  columns: z.array(BiColumn).min(1).max(60),
});
export type BiDataset = z.infer<typeof BiDataset>;
export const BiDatasetList = listOf(BiDataset);

export const BiFeedParams = z.object({ dataset: BiDatasetId });
export const BiFeedFormat = z.enum(["csv", "json"]);

export const BiFeedQuery = z.object({
  format: BiFeedFormat.optional(),
  /** Comma separated column ids; default every column allowed. */
  columns: z.string().max(600).optional(),
  limit: z.coerce.number().int().min(1).max(BI_FEED_LIMIT_MAX).optional(),
  /** `nextCursor` of the page before. */
  cursor: z.string().regex(/^[0-9]{1,9}$/).optional(),
});
export type BiFeedQuery = z.infer<typeof BiFeedQuery>;

const Cell = z.union([z.string(), z.number(), z.null()]);

export const BiFeed = z.object({
  dataset: BiDatasetId,
  generatedAt: Timestamp,
  columns: z.array(z.object({ id: z.string(), kind: BiColumnKind })),
  rows: z.array(z.array(Cell)),
  /** Columns left out because the token may not read them. */
  maskedColumns: z.array(z.string()),
  rowCount: z.number().int().min(0),
  nextCursor: z.string().nullable(),
});
export type BiFeed = z.infer<typeof BiFeed>;

/** The datasets one client key may read (empty: none, default deny). */
export const BiAllowList = z.object({
  apiKeyId: z.uuid(),
  datasets: z.array(BiDatasetId).max(60),
});
export type BiAllowList = z.infer<typeof BiAllowList>;
export const BiAllowSet = z.object({
  datasets: z.array(BiDatasetId).max(60)
    .refine((l) => new Set(l).size === l.length, "datasets must be unique"),
});
export type BiAllowSet = z.infer<typeof BiAllowSet>;
