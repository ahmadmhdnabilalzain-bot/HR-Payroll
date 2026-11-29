/**
 * Journal export (LEDGER 24bx). A pure formatter: posted journals in,
 * the rows of a file out. Used by the web demo and by the API, so the
 * two cannot disagree. It reads books and never changes them.
 *
 * Money is whole fils (bigint) until the last step, where it becomes a
 * decimal string of exactly two places; no floating point is used.
 * Totals are summed from the same fils that are written, so the file's
 * debits and credits are the books' debits and credits.
 *
 * Layouts
 * - `generic`: one row per journal line, our account codes and names.
 * - `summary`: one row per journal, with its totals.
 * - `xero`, `qbo`: the plain-CSV import files of two named systems, in
 *   the columns each vendor's own import guide names (see
 *   docs/research/2026-11-29-journal-export-import-guides.md). They need
 *   the client's account codes (Xero) or names (QuickBooks), so an
 *   unmapped account stops them. The generic layouts always work.
 */

export const EXPORT_LAYOUTS = ["generic", "summary", "xero", "qbo"] as const;
export type ExportLayout = (typeof EXPORT_LAYOUTS)[number];

/** The layouts a target system reads: they need the client's chart. */
export const IMPORT_READY: readonly ExportLayout[] = ["xero", "qbo"];

export const isImportReady = (l: ExportLayout): boolean =>
  IMPORT_READY.includes(l);

/** The Xero guide: "you can import up to 300 lines in one template file". */
export const XERO_LINE_LIMIT = 300;

/** One written cell: text (guarded), a whole number, or an amount. */
export type ExportCell = string | number | { fils: bigint };

export interface ExportLine {
  /** Our account code (four digits). */
  account: string;
  /** Our account's name. */
  name: string;
  debit: bigint;
  credit: bigint;
}

export interface ExportJournal {
  /** "PR-0001": the number the books show. */
  number: string;
  /** ISO posting date. */
  date: string;
  /** What posted it, in words ("Pay run"). */
  source: string;
  memo: string;
  /** The journal's own id or rule, so a line can be traced. */
  reference: string;
  lines: readonly ExportLine[];
}

export interface ClientAccount {
  code: string;
  name: string;
}

/** Our account code to the client's account. */
export type ClientMap = ReadonlyMap<string, ClientAccount>;

export interface ExportTotals {
  journals: number;
  lines: number;
  /** The rows written under the header (lines, or journals). */
  records: number;
  debit: bigint;
  credit: bigint;
}

export interface ExportTable {
  /** Rows above the header (the checksum row, when asked). */
  lead: ExportCell[][];
  header: string[];
  rows: ExportCell[][];
}

export type ExportFailure =
  | { ok: false; code: "EXPORT_EMPTY" }
  | { ok: false; code: "EXPORT_UNBALANCED"; journal: string }
  | { ok: false; code: "EXPORT_UNMAPPED"; unmapped: string[] }
  | { ok: false; code: "EXPORT_TOO_MANY_LINES"; limit: number; lines: number }
  | { ok: false; code: "EXPORT_BAD_AMOUNT"; journal: string };

export interface ExportOk {
  ok: true;
  layout: ExportLayout;
  table: ExportTable;
  totals: ExportTotals;
}

export type ExportResult = ExportOk | ExportFailure;

export interface ExportInput {
  layout: ExportLayout;
  journals: readonly ExportJournal[];
  map?: ClientMap | undefined;
  /** A checksum row above the header (generic and summary only). */
  checksum?: boolean | undefined;
  currency?: string | undefined;
}

// ---- money ------------------------------------------------------------

/** "933730.94" from fils: exact, two places, a minus sign when below 0. */
export function decimalOf(f: bigint): string {
  const neg = f < 0n;
  const a = neg ? -f : f;
  return `${neg ? "-" : ""}${a / 100n}.${String(a % 100n).padStart(2, "0")}`;
}

/** Journals dated from `from` to `to`, both days included. */
export function journalsInRange<T extends { date: string }>(
  journals: readonly T[], from: string | null, to: string | null): T[] {
  return journals.filter((j) => (from === null || j.date >= from) &&
    (to === null || j.date <= to));
}

// ---- layouts ----------------------------------------------------------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "30 Oct 2026": the form Xero's guide gives outside the US. */
export function xeroDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const month = MONTHS[Number(m) - 1];
  if (y === undefined || d === undefined || month === undefined) return iso;
  return `${Number(d)} ${month} ${y}`;
}

const GENERIC_HEADER = ["Date", "Journal id", "Source", "Memo",
  "Account code", "Account name", "Debit", "Credit", "Currency",
  "Reference"];
const SUMMARY_HEADER = ["Date", "Journal id", "Source", "Memo", "Lines",
  "Debit", "Credit", "Currency", "Reference"];
/** The columns Xero's import guide names. */
export const XERO_HEADER = ["Narration", "Date", "Description",
  "AccountCode", "TaxRate", "Amount"];
/** The columns QuickBooks Online's import guide names. */
export const QBO_HEADER = ["Journal No.", "Journal Date", "Account Name",
  "Journal/Description", "Debits", "Credits"];

const side = (v: bigint): ExportCell => v === 0n ? "" : { fils: v };

function sums(j: ExportJournal): { debit: bigint; credit: bigint } {
  let debit = 0n;
  let credit = 0n;
  for (const l of j.lines) {
    debit += l.debit;
    credit += l.credit;
  }
  return { debit, credit };
}

/** The accounts a layout cannot write, by our code. */
export function unmappedFor(layout: ExportLayout,
  journals: readonly ExportJournal[], map: ClientMap | undefined)
  : string[] {
  if (!isImportReady(layout)) return [];
  const bad = new Set<string>();
  for (const j of journals) {
    for (const l of j.lines) {
      const c = map?.get(l.account);
      const have = layout === "xero" ? c?.code : c?.name;
      if (have === undefined || have.trim() === "") bad.add(l.account);
    }
  }
  return [...bad].sort();
}

const checksumRow = (t: ExportTotals): ExportCell[] => ["Checksum",
  "records", t.records, "debits", { fils: t.debit }, "credits",
  { fils: t.credit }];

/** The text of a journal's description column. */
const describe = (j: ExportJournal): string =>
  j.memo === "" ? j.source : j.memo;

/** What a file of these journals holds, or why it cannot be made. */
export function buildExport(input: ExportInput): ExportResult {
  const { layout, journals } = input;
  if (journals.length === 0) return { ok: false, code: "EXPORT_EMPTY" };
  const currency = input.currency ?? "AED";
  let debit = 0n;
  let credit = 0n;
  let lines = 0;
  for (const j of journals) {
    const s = sums(j);
    if (j.lines.some((l) => l.debit < 0n || l.credit < 0n ||
      (l.debit > 0n && l.credit > 0n))) {
      return { ok: false, code: "EXPORT_BAD_AMOUNT", journal: j.number };
    }
    if (s.debit !== s.credit || j.lines.length < 2) {
      return { ok: false, code: "EXPORT_UNBALANCED", journal: j.number };
    }
    debit += s.debit;
    credit += s.credit;
    lines += j.lines.length;
  }
  const unmapped = unmappedFor(layout, journals, input.map);
  if (unmapped.length > 0) {
    return { ok: false, code: "EXPORT_UNMAPPED", unmapped };
  }
  if (layout === "xero" && lines > XERO_LINE_LIMIT) {
    return { ok: false, code: "EXPORT_TOO_MANY_LINES",
      limit: XERO_LINE_LIMIT, lines };
  }
  const map = input.map;
  const rows: ExportCell[][] = [];
  let header: string[];
  switch (layout) {
    case "generic":
      header = GENERIC_HEADER;
      for (const j of journals) {
        for (const l of j.lines) {
          rows.push([j.date, j.number, j.source, j.memo, l.account,
            l.name, side(l.debit), side(l.credit), currency,
            j.reference]);
        }
      }
      break;
    case "summary":
      header = SUMMARY_HEADER;
      for (const j of journals) {
        const s = sums(j);
        rows.push([j.date, j.number, j.source, j.memo, j.lines.length,
          { fils: s.debit }, { fils: s.credit }, currency, j.reference]);
      }
      break;
    case "xero":
      header = XERO_HEADER;
      for (const j of journals) {
        j.lines.forEach((l, i) => {
          rows.push([i === 0 ? `${j.number} ${describe(j)}` : "",
            i === 0 ? xeroDate(j.date) : "", describe(j),
            map?.get(l.account)?.code ?? "", "",
            { fils: l.debit - l.credit }]);
        });
      }
      break;
    case "qbo":
      header = QBO_HEADER;
      for (const j of journals) {
        for (const l of j.lines) {
          rows.push([j.number, j.date, map?.get(l.account)?.name ?? "",
            describe(j), side(l.debit), side(l.credit)]);
        }
      }
      break;
  }
  const totals: ExportTotals = { journals: journals.length, lines,
    records: layout === "summary" ? journals.length : lines, debit, credit };
  const lead = input.checksum === true && !isImportReady(layout)
    ? [checksumRow(totals)] : [];
  return { ok: true, layout, table: { lead, header, rows }, totals };
}

// ---- the written file --------------------------------------------------

/**
 * A cell a spreadsheet would read as a formula: tab or carriage return
 * first, or a first non-space character of = + - @ or their full-width
 * forms. The same rule as the server writer and migration 2020.
 */
const FORMULA = /^(?:[\t\r]| *[=+\-@＝＋－＠])/;
const NEEDS_QUOTES = /[",;\r\n]/;
const BOM = String.fromCharCode(0xfeff);

/** Text a spreadsheet would run as a formula gets a leading apostrophe. */
export const guardText = (t: string): string =>
  FORMULA.test(t) ? `'${t}` : t;

function cellText(c: ExportCell): string {
  if (typeof c === "number") {
    if (!Number.isSafeInteger(c)) throw new Error("not a whole number");
    return String(c);
  }
  if (typeof c === "string") {
    const safe = guardText(c);
    return NEEDS_QUOTES.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }
  // A real amount, negative or not, stays a number: never guarded.
  return decimalOf(c.fils);
}

export interface CsvOptions {
  /** A byte order mark, so Excel reads the file as UTF-8. */
  bom: boolean;
  /** A line above everything (the demo's own mark). Never in an
   * import-ready file: the caller leaves it out there. */
  mark?: string | null | undefined;
}

/** RFC 4180 lines, CRLF, UTF-8 text with an optional byte order mark. */
export function writeCsv(t: ExportTable, o: CsvOptions): string {
  const all: ExportCell[][] = [
    ...(o.mark === undefined || o.mark === null ? [] : [[o.mark]]),
    ...t.lead, t.header, ...t.rows];
  const body = all.map((r) => r.map(cellText).join(",")).join("\r\n");
  return `${o.bom ? BOM : ""}${body}\r\n`;
}

// ---- the client's chart and the mapping --------------------------------

export type ChartProblemCode = "empty-code" | "empty-name" |
  "duplicate-code" | "code-too-long" | "name-too-long" | "unsafe-text" |
  "wrong-columns";

export interface ChartProblem {
  /** Row number in the file (1 is the first line). */
  row: number;
  code: ChartProblemCode;
  text: string;
}

export interface ChartDryRun {
  accounts: ClientAccount[];
  problems: ChartProblem[];
  ok: boolean;
}

export const CLIENT_CODE_MAX = 40;
export const CLIENT_NAME_MAX = 120;

/**
 * The client's own code or name must not start like a formula or hold a
 * control character (migration 2020's rule): a guarded name would no
 * longer match the client's chart, so it is refused here instead.
 */
const UNSAFE_START = /^[\t\r\n =+@\-＝＋－＠]/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

export const unsafeClientText = (t: string): boolean =>
  UNSAFE_START.test(t) || CONTROL.test(t);

/**
 * A client's chart read from CSV rows (code, name). A first row that
 * reads "code, name" is a header. Nothing is changed: this is the dry
 * run, and the caller applies `accounts` only when `ok`.
 */
export function readClientChart(rows: readonly (readonly string[])[])
  : ChartDryRun {
  const problems: ChartProblem[] = [];
  const accounts: ClientAccount[] = [];
  const seen = new Set<string>();
  const head = rows[0];
  const hasHeader = head !== undefined && head.length >= 2 &&
    head[0]!.trim().toLowerCase() === "code" &&
    head[1]!.trim().toLowerCase() === "name";
  rows.forEach((r, i) => {
    if (i === 0 && hasHeader) return;
    const row = i + 1;
    if (r.length === 1 && r[0] === "") return;
    if (r.length !== 2) {
      problems.push({ row, code: "wrong-columns",
        text: `${r.length} columns` });
      return;
    }
    const code = r[0]!.trim();
    const name = r[1]!.trim();
    const bad = (c: ChartProblemCode, text: string) =>
      problems.push({ row, code: c, text });
    if (code === "") return bad("empty-code", "");
    if (name === "") bad("empty-name", code);
    if (code.length > CLIENT_CODE_MAX) bad("code-too-long", code);
    if (name.length > CLIENT_NAME_MAX) bad("name-too-long", code);
    if (unsafeClientText(code) || unsafeClientText(name)) {
      bad("unsafe-text", code);
    }
    if (seen.has(code)) bad("duplicate-code", code);
    seen.add(code);
    accounts.push({ code, name });
  });
  return { accounts, problems, ok: problems.length === 0 };
}

export type MapProblem = "unknown-our-account" | "not-in-chart" |
  "unsafe-text" | "empty";

/**
 * Whether one mapping row may be saved. `chart` is the client's chart
 * when one was imported; with no chart a typed code and name are taken
 * as given (the accountant types them), with the same safety rule.
 */
export function checkMapEntry(entry: { ours: string; client: ClientAccount },
  ourCodes: ReadonlySet<string>, chart: readonly ClientAccount[])
  : MapProblem | null {
  if (!ourCodes.has(entry.ours)) return "unknown-our-account";
  const { code, name } = entry.client;
  if (code.trim() === "" || name.trim() === "") return "empty";
  if (unsafeClientText(code) || unsafeClientText(name)) {
    return "unsafe-text";
  }
  if (chart.length > 0 && !chart.some((c) => c.code === code &&
    c.name === name)) return "not-in-chart";
  return null;
}
