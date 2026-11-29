import { parseTsv, toTsv } from "./tsv";

/**
 * The editable grid's brain, with no screen in it: cells are named by
 * row id and column key, edits are text against what is saved, and an
 * undo stack remembers whole edit sets. A cell whose text goes back to
 * what is saved stops counting as a change.
 */
export interface Change { rowId: string; colKey: string; text: string }

/** Pending edits: `rowId` and `colKey` joined, to the text typed. */
export type Edits = Readonly<Record<string, string>>;

export interface History {
  edits: Edits;
  past: Edits[];
  future: Edits[];
}

export const KEY_SEP = "\u0000";
export const cellKey = (rowId: string, colKey: string): string =>
  `${rowId}${KEY_SEP}${colKey}`;
export const splitKey = (k: string): { rowId: string; colKey: string } => {
  const i = k.indexOf(KEY_SEP);
  return { rowId: k.slice(0, i), colKey: k.slice(i + 1) };
};

export const EMPTY: History = { edits: {}, past: [], future: [] };

/** The most steps back that Undo remembers. */
export const DEPTH = 100;

export const pendingCount = (h: History): number =>
  Object.keys(h.edits).length;

/** The text a cell shows: what was typed, else what is saved. */
export const textOf = (h: History, rowId: string, colKey: string,
  saved: string): string => h.edits[cellKey(rowId, colKey)] ?? saved;

/**
 * Applies edits as one undo step. `saved` gives each cell's saved text,
 * so an edit equal to it is dropped. Returns the same history when
 * nothing changed (no empty undo step).
 */
export function apply(h: History, changes: readonly Change[],
  saved: (rowId: string, colKey: string) => string): History {
  const next: Record<string, string> = { ...h.edits };
  for (const c of changes) {
    const k = cellKey(c.rowId, c.colKey);
    if (c.text === saved(c.rowId, c.colKey)) delete next[k];
    else next[k] = c.text;
  }
  const same = Object.keys(next).length === Object.keys(h.edits).length &&
    Object.entries(next).every(([k, v]) => h.edits[k] === v);
  if (same) return h;
  return { edits: next, past: [...h.past, h.edits].slice(-DEPTH),
    future: [] };
}

export function undo(h: History): History {
  const prev = h.past[h.past.length - 1];
  if (prev === undefined) return h;
  return { edits: prev, past: h.past.slice(0, -1),
    future: [h.edits, ...h.future] };
}

export function redo(h: History): History {
  const [next, ...rest] = h.future;
  if (next === undefined) return h;
  return { edits: next, past: [...h.past, h.edits], future: rest };
}

/** Discard: every pending edit goes, nothing is left to undo to. */
export const discard = (): History => EMPTY;

// -- selection and ranges --------------------------------------------

export interface Cell { row: number; col: number }
export interface Range { anchor: Cell; focus: Cell }

export const single = (c: Cell): Range => ({ anchor: c, focus: c });

export function bounds(r: Range): { r0: number; r1: number; c0: number;
  c1: number } {
  return { r0: Math.min(r.anchor.row, r.focus.row),
    r1: Math.max(r.anchor.row, r.focus.row),
    c0: Math.min(r.anchor.col, r.focus.col),
    c1: Math.max(r.anchor.col, r.focus.col) };
}

export const inRange = (r: Range, c: Cell): boolean => {
  const b = bounds(r);
  return c.row >= b.r0 && c.row <= b.r1 && c.col >= b.c0 && c.col <= b.c1;
};

/** A cell kept inside a grid of `rows` by `cols`. */
export const clamp = (c: Cell, rows: number, cols: number): Cell =>
  ({ row: Math.max(0, Math.min(rows - 1, c.row)),
    col: Math.max(0, Math.min(cols - 1, c.col)) });

/** What the grid knows about its own shape, for copy, paste and fill. */
export interface Layout {
  rowIds: readonly string[];
  colKeys: readonly string[];
  /** The text a cell shows now (typed, else saved). */
  text(row: number, col: number): string;
  editable(row: number, col: number): boolean;
}

/** The range as clipboard text. */
export function copyRange(r: Range, l: Layout): string {
  const b = bounds(r);
  const rows: string[][] = [];
  for (let i = b.r0; i <= b.r1; i += 1) {
    const row: string[] = [];
    for (let j = b.c0; j <= b.c1; j += 1) row.push(l.text(i, j));
    rows.push(row);
  }
  return toTsv(rows);
}

export interface Pasted { changes: Change[]; skipped: number }

/**
 * Clipboard text placed at the selection. One value over a bigger
 * selection fills it (as spreadsheets do); a block lands with its top
 * left cell at the anchor and is cut at the grid's edge. Cells that
 * cannot be edited are skipped and counted.
 */
export function pasteAt(r: Range, tsv: string, l: Layout): Pasted {
  const m = parseTsv(tsv);
  if (m.length === 0) return { changes: [], skipped: 0 };
  const b = bounds(r);
  const changes: Change[] = [];
  let skipped = 0;
  const put = (i: number, j: number, text: string): void => {
    if (i >= l.rowIds.length || j >= l.colKeys.length) return;
    if (!l.editable(i, j)) {
      skipped += 1;
      return;
    }
    changes.push({ rowId: l.rowIds[i]!, colKey: l.colKeys[j]!, text });
  };
  const one = m.length === 1 && m[0]!.length === 1;
  if (one && (b.r1 > b.r0 || b.c1 > b.c0)) {
    for (let i = b.r0; i <= b.r1; i += 1) {
      for (let j = b.c0; j <= b.c1; j += 1) put(i, j, m[0]![0]!);
    }
  } else {
    m.forEach((line, di) => line.forEach((text, dj) =>
      put(b.r0 + di, b.c0 + dj, text)));
  }
  return { changes, skipped };
}

/** Fill down: each column's top cell copied to the cells below it. */
export function fillDown(r: Range, l: Layout): Pasted {
  const b = bounds(r);
  const changes: Change[] = [];
  let skipped = 0;
  if (b.r1 === b.r0) return { changes, skipped };
  for (let j = b.c0; j <= b.c1; j += 1) {
    const top = l.text(b.r0, j);
    for (let i = b.r0 + 1; i <= b.r1; i += 1) {
      if (!l.editable(i, j)) skipped += 1;
      else changes.push({ rowId: l.rowIds[i]!, colKey: l.colKeys[j]!,
        text: top });
    }
  }
  return { changes, skipped };
}

/** Delete: every editable cell of the range emptied. */
export function clearRange(r: Range, l: Layout): Pasted {
  const b = bounds(r);
  const changes: Change[] = [];
  let skipped = 0;
  for (let i = b.r0; i <= b.r1; i += 1) {
    for (let j = b.c0; j <= b.c1; j += 1) {
      if (!l.editable(i, j)) skipped += 1;
      else changes.push({ rowId: l.rowIds[i]!, colKey: l.colKeys[j]!,
        text: "" });
    }
  }
  return { changes, skipped };
}
