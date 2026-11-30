import type { DemoData } from "../../demo/data/types";
import type { DemoState, Role } from "../../demo/state";
import type { GrantId } from "../../nav/seats";

/**
 * Report builder (REP-018), BI feed (REP-020) and statutory templates
 * (REP-021): the shared shapes. One folder, no shared list edited.
 *
 * A DATASET is a named table a report can be built over. Datasets are
 * contributed as an ARRAY: any folder in `src` may add a file called
 * `report-datasets.ts` whose default export is `BuilderDataset[]`; the
 * registry (datasets.ts) gathers them with one glob, so another session
 * adds datasets without touching this folder.
 */
export interface Words { en: string; ar: string }

/** `money` cells are fils (bigint). `pay` marks a column that holds one
 * person's pay: no seat but HR and the General manager ever reads it,
 * whatever grant is held. Every `money` column is masked while amounts
 * are hidden and always for IT. */
export type ColKind = "text" | "number" | "money" | "date" | "enum";

export interface BuilderColumn {
  id: string;
  label: Words;
  kind: ColKind;
  /** One person's pay (salary, allowance, deduction, net). */
  pay?: boolean;
}

export type CellValue = string | number | bigint | null;
export type DataRow = Readonly<Record<string, CellValue>>;

export interface DatasetCtx { data: DemoData; state: DemoState }

export interface BuilderDataset {
  /** Unique across all contributed arrays (a clash throws). */
  id: string;
  label: Words;
  /** Where the rows come from, in one line (shown under the report). */
  source: Words;
  /** The base roles that may build over it. */
  roles: readonly Role[];
  /** Seat grants that may also build over it (totals only: never a
   * `pay` column). */
  grants?: readonly GrantId[];
  columns: readonly BuilderColumn[];
  /** Rows from the demo's own selectors; nothing is typed in. */
  rows(ctx: DatasetCtx): readonly DataRow[];
  /** How the rows are worked out, for the explain drawer. */
  explain: Words;
}

export type FilterOp = "eq" | "ne" | "gt" | "lt" | "contains" | "between";
export interface Filter {
  col: string;
  op: FilterOp;
  /** Text as typed; money in AED with up to two decimals. */
  value: string;
  /** `between` upper bound. */
  to?: string;
}
export type Agg = "sum" | "count" | "avg" | "min" | "max";

/** A report: what the builder saves as a named view. */
export interface ReportDef {
  dataset: string;
  /** Column ids, in order. */
  columns: readonly string[];
  filters: readonly Filter[];
  /** Group by one column (null: a plain list). */
  groupBy: string | null;
  /** Per non-group column, how a group adds it up (default: count for
   * text, sum for number and money). */
  aggs: Readonly<Record<string, Agg>>;
  sort: { col: string; dir: "asc" | "desc" } | null;
  /** A totals row at the foot. */
  totals: boolean;
  /** Optional, added later (analysis-bridge.ts); a saved view without
   * them runs exactly as before. A second grouping column. */
  groupBy2?: string | null;
  /** Add a chart spec to the result. */
  chart?: boolean;
  /** Add a pivot (first group down, second across) to the result. */
  pivot?: boolean;
}

/** Who is looking: the masking rule is applied from this, once. */
export interface Viewer {
  role: Role;
  grants: readonly GrantId[];
  hideAmounts: boolean;
}

export interface ResultColumn { id: string; label: Words; kind: ColKind;
  /** The column is shown as the mask for this viewer. */
  masked: boolean }

/** Display-ready: a masked cell is already MONEY_MASK text. Money that
 * may be shown stays `{ fils }` so the screen draws it with <Money/>. */
export type OutCell = string | number | { fils: bigint };

export interface RunResult {
  columns: readonly ResultColumn[];
  rows: readonly (readonly OutCell[])[];
  /** Same length as `columns`, or null when `totals` is off. */
  totals: readonly OutCell[] | null;
  /** Column ids the viewer may not read, dropped or masked. */
  refused: readonly string[];
  /** Plain-language notes: a filter or sort on a masked column was
   * ignored so the order and the count cannot leak an amount. */
  notes: readonly Words[];
  rowCount: number;
}

/** A saved view. Sharing is by seat (base role), never by person. */
export interface SavedReport {
  id: string;
  name: string;
  def: ReportDef;
  by: string;
  role: Role;
  on: string;
  /** Base roles it is shared with, besides its owner's. */
  sharedWith: readonly Role[];
}

export interface FeedToken {
  id: string;
  /** The client's own name for it (a BI workspace, a spreadsheet). */
  client: string;
  /** Dataset ids the token may read. */
  datasets: readonly string[];
  /** Demo only: the visible part. The secret is never stored. */
  prefix: string;
  by: string;
  on: string;
  revoked: boolean;
}

export interface BuilderLogEntry { seq: number; at: string; by: string;
  role: Role; text: string }

/** The module's one state slice. `on` is the setting (OFF by default:
 * the Zarqan story, its goldens and headline figures never move). */
export interface BuilderSlice {
  rbuilder: {
    on: boolean;
    views: SavedReport[];
    tokens: FeedToken[];
    log: BuilderLogEntry[];
    next: number;
  };
}

export type BuilderAction =
  | { type: "rb-set"; on: boolean }
  | { type: "rb-view-save"; view: Omit<SavedReport, "id"> }
  | { type: "rb-view-remove"; id: string }
  | { type: "rb-view-share"; id: string; sharedWith: readonly Role[] }
  | { type: "rb-token-add"; token: Omit<FeedToken, "id"> }
  | { type: "rb-token-revoke"; id: string }
  | { type: "rb-export"; what: string; format: "csv" | "pdf" | "json";
    by: string; role: Role; on: string };

export const BUILDER_INITIAL: BuilderSlice = { rbuilder: { on: true,
  views: [], tokens: [], log: [], next: 1 } };
