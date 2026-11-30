import { fils, type Fils } from "@payroll/engine";
import type { GrantId } from "../../nav/seats";
import type { Role } from "../../demo/state";
import { filsDecimal } from "../../lib/csv";
import type { Cell } from "../../lib/csv";
import type { Lang } from "../../i18n/types";
import type { PdfCell, PdfDoc } from "../../pdf/types";
import type { Sheet } from "../../lib/xlsx";
import { MONEY_MASK, amountsHidden } from "../../ui/mask";
import type {
  Agg, BuilderColumn, BuilderDataset, CellValue, DataRow, DatasetCtx,
  Filter, OutCell, ReportDef, ResultColumn, RunResult, Viewer, Words,
} from "./types";

/**
 * The report builder's engine: pure, no screen, no clock. One place
 * applies the masking rule, so the screen, the CSV, the Excel file and
 * the PDF all show the same thing.
 *
 * The rules (each has a test in builder-masking.test.ts):
 * - A `pay` column is read by HR and the General manager only; no grant
 *   adds it. For any other seat it is dropped and listed in `refused`.
 * - A money or pay column is the mask (cells, group sums, totals) while
 *   amounts are hidden, and always for IT.
 * - A filter, sort or group by on such a column is ignored, with a
 *   note, so order, count and grouping cannot give an amount away.
 */

type Raw = CellValue;

const PAY_ROLES: readonly Role[] = ["hr", "gm"];

export function viewerOf(s: { role: Role; seatGrants: readonly GrantId[];
  hideAmounts: boolean }): Viewer {
  return { role: s.role, grants: s.seatGrants, hideAmounts: s.hideAmounts };
}

const payAllowed = (v: Viewer): boolean => PAY_ROLES.includes(v.role);
const isAmount = (c: BuilderColumn): boolean =>
  c.kind === "money" || c.pay === true;

/** The seat's base role, or one of its grants, may build over it. */
export function mayUse(ds: BuilderDataset, v: Viewer): boolean {
  return ds.roles.includes(v.role) ||
    (ds.grants ?? []).some((g) => v.grants.includes(g));
}

/** The columns this seat may read at all (masking is separate). */
export function visibleColumns(ds: BuilderDataset, v: Viewer)
  : BuilderColumn[] {
  if (!mayUse(ds, v)) return [];
  return ds.columns.filter((c) => c.pay !== true || payAllowed(v));
}

export function defaultDef(ds: BuilderDataset, v: Viewer): ReportDef {
  return { dataset: ds.id,
    columns: visibleColumns(ds, v).slice(0, 6).map((c) => c.id),
    filters: [], groupBy: null, aggs: {}, sort: null, totals: false };
}

// ---- values ----------------------------------------------------------

/** "1,234.5" in AED to fils; null when it is not an amount. */
function parseFils(text: string): bigint | null {
  const t = text.trim().replace(/[,\s]/g, "").replace(/^AED/i, "");
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  const v = BigInt(m[2]!) * 100n + BigInt((m[3] ?? "").padEnd(2, "0") || "0");
  return m[1] === "-" ? -v : v;
}

function toBig(v: Raw): bigint | null {
  if (typeof v === "bigint") return v;
  if (typeof v === "number") return BigInt(Math.round(v));
  return null;
}

function cmp(a: Raw, b: Raw): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === "bigint" && typeof b === "bigint") {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Text of a cell for `contains`, `eq` on text and dates. */
/** Order by direction; an empty cell is last either way. */
function ordered(a: Raw, b: Raw, dir: number): number {
  if (a === null || b === null) return cmp(a, b);
  return dir * cmp(a, b);
}

function textOf(c: BuilderColumn, v: Raw): string {
  if (v === null) return "";
  if (typeof v === "bigint") {
    return c.kind === "money" ? filsDecimal(fils(v)) : String(v);
  }
  return String(v);
}

/** The filter's typed bound(s), or null when the value does not read. */
function bound(c: BuilderColumn, text: string): Raw {
  if (c.kind === "money") return parseFils(text);
  if (c.kind === "number") {
    const n = Number(text.trim().replace(/,/g, ""));
    return text.trim() === "" || Number.isNaN(n) ? null : n;
  }
  return text.trim();
}

export function matches(c: BuilderColumn, f: Filter, v: Raw): boolean {
  const lo = bound(c, f.value);
  if (lo === null) return true;
  if (f.op === "contains") {
    return textOf(c, v).toLowerCase().includes(String(lo).toLowerCase());
  }
  if (v === null) return f.op === "ne";
  const text = c.kind === "text" || c.kind === "enum";
  const a: Raw = text ? textOf(c, v).toLowerCase() : v;
  const b: Raw = text ? String(lo).toLowerCase() : lo;
  switch (f.op) {
    case "eq": return cmp(a, b) === 0;
    case "ne": return cmp(a, b) !== 0;
    case "gt": return cmp(a, b) > 0;
    case "lt": return cmp(a, b) < 0;
    case "between": {
      const hi = f.to === undefined ? null : bound(c, f.to);
      if (hi === null) return true;
      const h: Raw = text ? String(hi).toLowerCase() : hi;
      return cmp(a, b) >= 0 && cmp(a, h) <= 0;
    }
    default: return true;
  }
}

// ---- aggregates ------------------------------------------------------

const defaultAgg = (c: BuilderColumn): Agg =>
  c.kind === "number" || c.kind === "money" ? "sum" : "count";

function aggAllowed(c: BuilderColumn, a: Agg): boolean {
  if (a === "count" || a === "min" || a === "max") return true;
  return c.kind === "number" || c.kind === "money";
}

/** Half away from zero, in fils, with bigint only. */
function divRound(sum: bigint, n: bigint): bigint {
  const neg = sum < 0n;
  const a = neg ? -sum : sum;
  const q = a / n;
  const r = a % n;
  const up = r * 2n >= n ? q + 1n : q;
  return neg ? -up : up;
}

function aggregate(c: BuilderColumn, a: Agg, values: readonly Raw[]): Raw {
  if (a === "count") return values.length;
  const some = values.filter((x) => x !== null);
  if (some.length === 0) return null;
  if (a === "min" || a === "max") {
    return some.reduce((m, x) => (a === "min" ? cmp(x, m) < 0
      : cmp(x, m) > 0) ? x : m);
  }
  if (c.kind === "money") {
    const sum = some.reduce<bigint>((s, x) => s + (toBig(x) ?? 0n), 0n);
    return a === "sum" ? sum : divRound(sum, BigInt(some.length));
  }
  const sum = some.reduce<number>((s, x) => s + Number(x), 0);
  return a === "sum" ? sum : Math.round(sum / some.length * 100) / 100;
}

const aggKind = (c: BuilderColumn, a: Agg): ResultColumn["kind"] =>
  a === "count" ? "number" : c.kind;

// ---- validation ------------------------------------------------------

/** Problems with a definition, in plain words (empty: fine to run). */
export function validateDef(def: ReportDef, ds: BuilderDataset, v: Viewer)
  : string[] {
  const out: string[] = [];
  const all = new Map(ds.columns.map((c) => [c.id, c]));
  const ok = new Set(visibleColumns(ds, v).map((c) => c.id));
  if (def.dataset !== ds.id) out.push("The report is for another dataset.");
  if (!mayUse(ds, v)) out.push("This seat may not build over this data.");
  if (def.columns.length === 0) out.push("Choose at least one column.");
  const known = (id: string, what: string): BuilderColumn | null => {
    const c = all.get(id);
    if (c === undefined) {
      out.push(`${what} uses a column that does not exist: ${id}.`);
      return null;
    }
    if (!ok.has(id)) out.push(`${what} uses "${c.label.en}", which this ` +
      `seat may not read.`);
    return c;
  };
  for (const id of def.columns) known(id, "The report");
  for (const f of def.filters) {
    const c = known(f.col, "A filter");
    if (c === null) continue;
    if (f.value.trim() === "") out.push(`The filter on "${c.label.en}" ` +
      `has no value.`);
    else if (bound(c, f.value) === null) {
      out.push(`The filter value for "${c.label.en}" is not a ` +
        `${c.kind === "money" ? "valid amount" : "number"}.`);
    }
    if (f.op === "between" && (f.to === undefined || f.to.trim() === "")) {
      out.push(`The filter on "${c.label.en}" needs an upper value.`);
    }
  }
  if (def.groupBy !== null) known(def.groupBy, "The grouping");
  for (const [id, a] of Object.entries(def.aggs)) {
    const c = all.get(id);
    if (c !== undefined && !aggAllowed(c, a)) {
      out.push(`"${c.label.en}" cannot be added up as ${a}.`);
    }
  }
  if (def.sort !== null) known(def.sort.col, "The sort");
  return out;
}

// ---- run -------------------------------------------------------------

function note(en: string, ar: string): Words { return { en, ar }; }

/** Run a definition for one viewer. The masking rule is applied here. */
export function runReport(def: ReportDef, ds: BuilderDataset,
  ctx: DatasetCtx, v: Viewer): RunResult {
  const notes: Words[] = [];
  const addNote = (w: Words): void => {
    if (!notes.some((n) => n.en === w.en)) notes.push(w);
  };
  if (!mayUse(ds, v)) {
    addNote(note("This seat may not build reports over this data.",
      "لا يجوز لهذا المقعد بناء تقارير على هذه البيانات."));
    return { columns: [], rows: [], totals: null,
      refused: ds.columns.map((c) => c.id), notes, rowCount: 0 };
  }
  const hide = amountsHidden(v);
  const all = new Map(ds.columns.map((c) => [c.id, c]));
  const readable = new Set(visibleColumns(ds, v).map((c) => c.id));
  const refused = new Set<string>();
  const maskedCol = (c: BuilderColumn): boolean => hide && isAmount(c);
  const refuse = (id: string): void => {
    if (all.has(id) && !readable.has(id)) refused.add(id);
  };

  const selected: BuilderColumn[] = [];
  for (const id of def.columns) {
    const c = all.get(id);
    if (c === undefined || selected.includes(c)) continue;
    if (!readable.has(id)) refuse(id);
    else selected.push(c);
  }

  /** A column that may steer rows (filter, sort, group): readable and
   * not masked. Otherwise a note says it was ignored. */
  const steer = (id: string, what: "filter" | "sort" | "group")
    : BuilderColumn | null => {
    const c = all.get(id);
    if (c === undefined) return null;
    if (!readable.has(id) || maskedCol(c)) {
      refuse(id);
      const en = what === "filter" ? "filtered by"
        : what === "sort" ? "sorted by" : "grouped by";
      const ar = what === "filter" ? "التصفية حسب"
        : what === "sort" ? "الترتيب حسب" : "التجميع حسب";
      addNote(note(
        `The report was not ${en} "${c.label.en}": an amount stays ` +
        `hidden, and so does the order or count it would give away.`,
        `لم يُطبَّق ${ar} "${c.label.ar}": يبقى المبلغ مخفياً، ` +
        `وكذلك الترتيب أو العدد الذي قد يكشفه.`));
      return null;
    }
    return c;
  };

  let rows = ds.rows(ctx);
  for (const f of def.filters) {
    const c = steer(f.col, "filter");
    if (c === null) continue;
    rows = rows.filter((r) => matches(c, f, r[c.id] ?? null));
  }

  const groupCol = def.groupBy === null ? null
    : steer(def.groupBy, "group");
  const sortCol = def.sort === null ? null : steer(def.sort.col, "sort");
  const dir = def.sort?.dir === "desc" ? -1 : 1;

  const label = (c: BuilderColumn): Words => c.label;
  const out = (c: BuilderColumn, val: Raw, kind: ResultColumn["kind"])
    : OutCell => {
    if (maskedCol(c)) return MONEY_MASK;
    if (val === null) return "";
    if (kind === "money") {
      const b = toBig(val);
      return b === null ? "" : { fils: fils(b) };
    }
    if (typeof val === "bigint") return Number(val);
    return val;
  };

  let resultCols: ResultColumn[];
  let body: Raw[][];
  let totalRaw: Raw[] | null;

  if (groupCol !== null) {
    const rest = selected.filter((c) => c !== groupCol);
    const cols = [groupCol, ...rest];
    const aggOf = (c: BuilderColumn): Agg => {
      const a = def.aggs[c.id];
      return a !== undefined && aggAllowed(c, a) ? a : defaultAgg(c);
    };
    const groups = new Map<string, DataRow[]>();
    for (const r of rows) {
      const k = String(r[groupCol.id] ?? "");
      const g = groups.get(k);
      if (g === undefined) groups.set(k, [r]);
      else g.push(r);
    }
    resultCols = cols.map((c, i) => {
      const kind = i === 0 ? c.kind : aggKind(c, aggOf(c));
      return { id: c.id, label: label(c), kind, masked: maskedCol(c) };
    });
    body = [...groups.values()].map((g) => cols.map((c, i) => i === 0
      ? g[0]![c.id] ?? null
      : aggregate(c, aggOf(c), g.map((r) => r[c.id] ?? null))));
    const si = sortCol === null ? 0 : cols.indexOf(sortCol);
    const sdir = sortCol === null ? 1 : dir;
    if (si >= 0) {
      body.sort((a, b) =>
        ordered(a[si] ?? null, b[si] ?? null, sdir));
    }
    totalRaw = cols.map((c, i) => i === 0 ? null
      : aggregate(c, aggOf(c), rows.map((r) => r[c.id] ?? null)));
  } else {
    resultCols = selected.map((c) => ({ id: c.id, label: label(c),
      kind: c.kind, masked: maskedCol(c) }));
    let sorted: readonly DataRow[] = rows;
    if (sortCol !== null) {
      sorted = [...rows].sort((a, b) =>
        ordered(a[sortCol.id] ?? null, b[sortCol.id] ?? null, dir));
    }
    body = sorted.map((r) => selected.map((c) => r[c.id] ?? null));
    totalRaw = selected.map((c) => c.kind === "money" ||
      c.kind === "number" ? aggregate(c, "sum", rows.map((r) =>
        r[c.id] ?? null)) : null);
  }

  const outRows = body.map((r) => r.map((val, i) =>
    out(colOf(resultCols, selected, groupCol, i), val,
      resultCols[i]!.kind)));
  let totals: OutCell[] | null = null;
  if (def.totals) {
    const labelAt = resultCols.findIndex((c) => c.kind !== "money" &&
      c.kind !== "number" && !c.masked);
    totals = (totalRaw ?? []).map((val, i) => {
      const c = colOf(resultCols, selected, groupCol, i);
      if (i === labelAt) return "Total";
      if (val === null) return maskedCol(c) ? MONEY_MASK : "";
      return out(c, val, resultCols[i]!.kind);
    });
  }
  return { columns: resultCols, rows: outRows, totals,
    refused: [...refused], notes, rowCount: outRows.length };
}

/** The dataset column behind result column `i`. */
function colOf(res: readonly ResultColumn[], selected: readonly BuilderColumn[],
  groupCol: BuilderColumn | null, i: number): BuilderColumn {
  const id = res[i]!.id;
  const c = groupCol !== null && groupCol.id === id ? groupCol
    : selected.find((x) => x.id === id);
  return c ?? { id, label: res[i]!.label, kind: res[i]!.kind };
}

// ---- files -----------------------------------------------------------

const cellOf = (c: OutCell): Cell =>
  typeof c === "object" ? { fils: c.fils as Fils } : c;

/** The result as one sheet (CSV and Excel). English labels. */
export function resultSheet(r: RunResult, title: string,
  period?: string): Sheet {
  const subtitle = [period, ...r.notes.map((n) => n.en)]
    .filter((x): x is string => x !== undefined).join(" | ");
  const money = r.columns.flatMap((c, i) =>
    c.kind === "money" ? [i] : []);
  return { name: title, title,
    ...(subtitle === "" ? {} : { subtitle }),
    header: r.columns.map((c) => c.label.en),
    rows: r.rows.map((row) => row.map(cellOf)),
    ...(r.totals === null ? {} : { total: r.totals.map(cellOf) }),
    ...(money.length === 0 ? {} : { money }) };
}

/** The result as a PDF document (A4 landscape, the file's language). */
export function resultPdfDoc(r: RunResult, title: string, lang: Lang,
  period?: string): PdfDoc {
  const money = r.columns.flatMap((c, i) =>
    c.kind === "money" ? [i] : []);
  const cell = (c: OutCell): PdfCell => cellOf(c);
  const masked = r.columns.some((c) => c.masked);
  return { kind: "report", title,
    ...(period === undefined ? {} : { subtitle: period }),
    lang, landscape: r.columns.length > 5,
    ...(masked ? { hideAmounts: true } : {}),
    sections: [
      { table: { columns: r.columns.map((c) => c.label[lang]),
        rows: r.rows.map((row) => row.map(cell)),
        ...(r.totals === null ? {} : { total: r.totals.map(cell) }),
        ...(money.length === 0 ? {} : { money }) } },
      ...(r.notes.length === 0 ? []
        : [{ paragraphs: r.notes.map((n) => n[lang]) }]),
    ] };
}
