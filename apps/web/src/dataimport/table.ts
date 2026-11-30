import { parseCsv } from "../lib/csv";
import { cleanText } from "./norm";

/**
 * A pasted or picked CSV read in the browser (nothing is uploaded):
 * a header and the data rows, with quoted commas, doubled quotes,
 * CRLF and a byte order mark handled by the shared parser. Blank rows
 * are dropped; a row's number is its place among the data rows.
 */
export const MAX_ROWS = 5000;
export const MAX_CHARS = 2_000_000;

export interface Table {
  headers: string[];
  /** Each data row as cells; `row` is 1-based among the data rows. */
  rows: { row: number; cells: string[] }[];
  /** Why the file cannot be read at all, or null. */
  problem: "empty" | "no-rows" | "too-big" | "too-many-rows" | null;
}

export function readTable(text: string): Table {
  const none = (problem: Table["problem"]): Table =>
    ({ headers: [], rows: [], problem });
  if (text.trim() === "") return none("empty");
  if (text.length > MAX_CHARS) return none("too-big");
  const all = parseCsv(text).filter((r) =>
    r.some((c) => cleanText(c) !== ""));
  const [head, ...data] = all;
  if (head === undefined) return none("empty");
  if (data.length === 0) return { headers: head.map(cleanText),
    rows: [], problem: "no-rows" };
  if (data.length > MAX_ROWS) return none("too-many-rows");
  return { headers: head.map(cleanText), problem: null,
    rows: data.map((cells, i) => ({ row: i + 1, cells })) };
}

/** Which column (index) holds each field; null = not mapped. */
export type Mapping = Record<string, number | null>;

export interface FieldWords {
  id: string;
  /** Header spellings that mean this field (lower case, letters and
   * digits only; Arabic headers too). */
  words: readonly string[];
}

const squash = (h: string): string =>
  cleanText(h).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** First unused column whose header matches a field's words. */
export function guessMapping(headers: readonly string[],
  fields: readonly FieldWords[]): Mapping {
  const heads = headers.map(squash);
  const used = new Set<number>();
  const out: Mapping = {};
  for (const f of fields) {
    const at = heads.findIndex((h, i) => !used.has(i) &&
      f.words.includes(h));
    out[f.id] = at < 0 ? null : at;
    if (at >= 0) used.add(at);
  }
  return out;
}

/** A cell by field, or "" when the field is not mapped or short. */
export function cellOf(cells: readonly string[], m: Mapping,
  field: string): string {
  const at = m[field];
  return at === null || at === undefined ? "" : cells[at] ?? "";
}
