import type { Fils } from "@payroll/engine";
import { parseAmountInput } from "../i18n/amount-input";
import { parseCsv } from "../lib/csv";
import { bandKey, LIMITS, type Band } from "./model";

/**
 * The survey paste, read strictly and all at once (pure). A row with
 * any fault is reported with its line and column and nothing is saved
 * until every row is clean. Amounts are AED, read as text into whole
 * fils (no floats anywhere). Accepts comma or tab separated text (a
 * paste from a spreadsheet is tabs), quoted fields, thousands
 * separators, Arabic-Indic digits and a leading byte order mark.
 */

export type ErrCode = "empty" | "too-long" | "too-many" | "header" |
  "cols" | "grade" | "grade-ladder" | "family" | "amount" | "order" |
  "source" | "date" | "date-future" | "dup";

export interface RowError {
  /** The line in the paste, counting the header as line 1. */
  line: number;
  code: ErrCode;
  /** The column name as the header spells it ("" for the whole row). */
  col: string;
}

export interface Parsed {
  bands: Band[];
  errors: RowError[];
  /** Data rows seen (clean or not). */
  seen: number;
}

export interface ParseCtx {
  /** Grades on the company ladder, e.g. [1, 2, ... 10]. */
  grades: readonly number[];
  /** The demo's today (ISO): a survey cannot be dated after it. */
  asOf: string;
}

type Col = "grade" | "family" | "min" | "mid" | "max" | "source" | "date";
const ALIASES: Record<Col, readonly string[]> = {
  grade: ["grade"],
  family: ["job family", "family", "job_family", "jobfamily"],
  min: ["min", "minimum"], mid: ["mid", "midpoint", "mid point"],
  max: ["max", "maximum"],
  source: ["source label", "source", "label", "source_label"],
  date: ["survey date", "date", "survey_date"],
};
const COLS = Object.keys(ALIASES) as Col[];
const norm = (s: string): string => s.trim().toLowerCase()
  .replace(/\s+/g, " ");

/** Rows of cells: commas (RFC 4180) or, for a paste from a sheet, tabs. */
export function cells(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const lines = clean.split(/\r\n|\r|\n/);
  const first = lines[0] ?? "";
  if (first.includes("\t") && !first.includes(",")) {
    return lines.map((l) => l.split("\t"));
  }
  return parseCsv(clean);
}

function header(row: readonly string[]): Map<Col, number> | null {
  const at = new Map<Col, number>();
  row.forEach((h, i) => {
    const c = COLS.find((k) => ALIASES[k].includes(norm(h)));
    if (c !== undefined && !at.has(c)) at.set(c, i);
  });
  return COLS.every((c) => at.has(c)) ? at : null;
}

const GRADE = /^(\d{1,2})([A-Za-z])?$/;

/** A real calendar day, written YYYY-MM-DD. */
export function isIsoDay(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m === null) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])] as
    [number, number, number];
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return y >= 1990 && mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1]!;
}

/** An AED amount (optionally written with AED), above zero. */
export function amountOf(text: string): Fils | null {
  const t = text.trim().replace(/^aed\s*/i, "").replace(/\s*aed$/i, "");
  try {
    const f = parseAmountInput(t);
    return f > 0n ? f : null;
  } catch {
    return null;
  }
}

const oneLine = (s: string, max: number): boolean =>
  s !== "" && s.length <= max && !/[\u0000-\u001f\u007f]/.test(s);

/** One row's reader: its cells by column, and where faults go. */
class RowReader {
  readonly errs: RowError[] = [];
  constructor(private readonly r: readonly string[],
    private readonly at: Map<Col, number>,
    private readonly names: readonly string[],
    private readonly line: number) {}

  get(c: Col): string {
    return (this.r[this.at.get(c)!] ?? "").trim();
  }

  bad(code: ErrCode, c: Col): void {
    this.errs.push({ line: this.line, code,
      col: this.names[this.at.get(c)!] ?? c });
  }
}

function amounts(x: RowReader): [Fils, Fils, Fils] | null {
  const v = (["min", "mid", "max"] as const).map((c) => {
    const f = amountOf(x.get(c));
    if (f === null) x.bad("amount", c);
    return f;
  });
  const [min, mid, max] = v;
  if (min == null || mid == null || max == null) return null;
  if (!(min <= mid && mid <= max && min < max)) {
    x.bad("order", "mid");
    return null;
  }
  return [min, mid, max];
}

function rowOf(x: RowReader, ctx: ParseCtx): Band | null {
  const g = GRADE.exec(x.get("grade"));
  if (g === null) x.bad("grade", "grade");
  else if (!ctx.grades.includes(Number(g[1]))) x.bad("grade-ladder", "grade");
  if (!oneLine(x.get("family"), LIMITS.family)) x.bad("family", "family");
  if (!oneLine(x.get("source"), LIMITS.source)) x.bad("source", "source");
  const date = x.get("date");
  if (!isIsoDay(date)) x.bad("date", "date");
  else if (date > ctx.asOf) x.bad("date-future", "date");
  const a = amounts(x);
  if (x.errs.length > 0 || a === null || g === null) return null;
  return { grade: `${Number(g[1])}${(g[2] ?? "").toUpperCase()}`,
    family: x.get("family"), min: a[0], mid: a[1], max: a[2],
    source: x.get("source"), date };
}

const refuse = (code: ErrCode, line: number, seen = 0): Parsed =>
  ({ bands: [], errors: [{ line, code, col: "" }], seen });

export function parseSurvey(text: string, ctx: ParseCtx): Parsed {
  if (text.trim() === "") return refuse("empty", 0);
  if (text.length > LIMITS.chars) return refuse("too-long", 0);
  const rows = cells(text);
  const head = rows[0] ?? [];
  const at = header(head);
  if (at === null) return refuse("header", 1);
  const names = head.map((h) => h.trim());
  const data = rows.slice(1).map((r, i): [string[], number] => [r, i + 2])
    .filter(([r]) => !(r.length === 1 && (r[0] ?? "").trim() === ""));
  if (data.length === 0) return refuse("empty", 0);
  if (data.length > LIMITS.rows) return refuse("too-many", 0, data.length);
  const out: Parsed = { bands: [], errors: [], seen: data.length };
  const keys = new Set<string>();
  for (const [r, line] of data) {
    const x = new RowReader(r, at, names, line);
    if (r.length !== head.length) x.errs.push({ line, code: "cols", col: "" });
    const b = r.length === head.length ? rowOf(x, ctx) : null;
    out.errors.push(...x.errs);
    if (b === null) continue;
    if (keys.has(bandKey(b))) {
      out.errors.push({ line, code: "dup", col: names[at.get("family")!]
        ?? "" });
      continue;
    }
    keys.add(bandKey(b));
    out.bands.push(b);
  }
  return out;
}

/** What saving would do to what is stored. */
export function plan(stored: readonly Band[], incoming: readonly Band[],
  mode: "replace" | "append"): { added: number; updated: number;
  dropped: number } {
  const have = new Set(stored.map(bandKey));
  const updated = incoming.filter((b) => have.has(bandKey(b))).length;
  return mode === "replace"
    ? { added: incoming.length, updated: 0, dropped: stored.length }
    : { added: incoming.length - updated, updated, dropped: 0 };
}

/** The stored list after a save (a pure merge; the reducer uses it). */
export function merged(stored: readonly Band[], incoming: readonly Band[],
  mode: "replace" | "append"): Band[] {
  if (mode === "replace") return [...incoming];
  const keys = new Set(incoming.map(bandKey));
  return [...stored.filter((b) => !keys.has(bandKey(b))), ...incoming];
}
