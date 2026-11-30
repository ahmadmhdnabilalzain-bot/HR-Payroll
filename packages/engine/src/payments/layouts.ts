import { add, fils, type Fils } from "../money";
import { sumLines } from "./package";
import {
  PaymentError,
  type BankResultLine,
  type PaymentPurpose,
} from "./types";

/**
 * The file layout registry: how a payment file and a result file are
 * written for one channel (field order, widths, separator, date and
 * amount format, header and footer). Pure: `render` and `parse` are
 * deterministic and each reads back what the other writes.
 *
 * The three layouts here are demo layouts, named so that no real
 * institution is implied. When a client's institution is known, its
 * own layout is added from its file template (LEDGER 24bc). The salary
 * file (WPS SIF, packages/wps) is not a layout here and is unchanged.
 */
export type FieldKey =
  | "record" | "date" | "batch" | "count" | "total" | "line"
  | "reference" | "account" | "name" | "amount" | "status" | "code";

export interface LayoutField {
  key: FieldKey;
  /** Fixed width: the exact width. Separated: the longest allowed. */
  width: number;
}

export type DateFormat = "YYYYMMDD" | "DD/MM/YYYY" | "YYYY-MM-DD";

/** `fils`: whole fils, digits only. `decimal`: dirhams, a point, two
 * digits ("1234.50"). */
export type AmountFormat = "fils" | "decimal";

export interface FileLayout {
  id: string;
  name: string;
  /** "" means fixed width; otherwise the field separator. */
  separator: "" | "," | "|";
  dateFormat: DateFormat;
  amountFormat: AmountFormat;
  /** The record type each row starts with. */
  tags: { header: string; payment: string; result: string;
    footer: string };
  header: readonly LayoutField[];
  payment: readonly LayoutField[];
  result: readonly LayoutField[];
  footer: readonly LayoutField[];
}

/** One payment as a layout writes it. */
export interface LayoutPayment {
  line: number;
  reference: string;
  account: string;
  name: string;
  fils: Fils;
}

/** What a payment file says, header to footer. */
export interface PaymentDoc {
  purpose: PaymentPurpose;
  /** ISO date, "2026-10-27": given by the caller, never a clock. */
  date: string;
  batchId: string;
  lines: readonly LayoutPayment[];
}

export interface ResultDoc {
  date: string;
  batchId: string;
  lines: readonly BankResultLine[];
}

const f = (key: FieldKey, width: number): LayoutField => ({ key, width });

const TAGS = { header: "H", payment: "D", result: "R", footer: "T" };

/** The demo layouts. None is any institution's format. */
export const LAYOUTS: readonly FileLayout[] = [
  { id: "demo-a", name: "Demo layout A (fixed width)", separator: "",
    dateFormat: "YYYYMMDD", amountFormat: "fils", tags: TAGS,
    header: [f("record", 1), f("date", 8), f("batch", 20), f("count", 6)],
    payment: [f("record", 1), f("line", 6), f("reference", 20),
      f("account", 34), f("name", 35), f("amount", 15)],
    result: [f("record", 1), f("reference", 20), f("account", 34),
      f("amount", 15), f("status", 8), f("code", 12)],
    footer: [f("record", 1), f("count", 6), f("total", 18)] },
  { id: "demo-b", name: "Demo layout B (comma separated)", separator: ",",
    dateFormat: "DD/MM/YYYY", amountFormat: "decimal", tags: TAGS,
    header: [f("record", 1), f("batch", 40), f("date", 10), f("count", 6)],
    payment: [f("record", 1), f("reference", 40), f("name", 70),
      f("account", 34), f("amount", 18), f("line", 6)],
    result: [f("record", 1), f("reference", 40), f("status", 8),
      f("code", 16), f("account", 34), f("amount", 18)],
    footer: [f("record", 1), f("total", 18), f("count", 6)] },
  { id: "demo-c", name: "Demo layout C (pipe separated)", separator: "|",
    dateFormat: "YYYY-MM-DD", amountFormat: "decimal", tags: TAGS,
    header: [f("record", 1), f("date", 10), f("count", 6), f("batch", 40)],
    payment: [f("record", 1), f("line", 6), f("account", 34),
      f("amount", 18), f("reference", 40), f("name", 70)],
    result: [f("record", 1), f("account", 34), f("amount", 18),
      f("reference", 40), f("status", 8), f("code", 16)],
    footer: [f("record", 1), f("count", 6), f("total", 18)] },
];

export const DEFAULT_LAYOUT = "demo-a";

export const layoutOf = (id: string): FileLayout | undefined =>
  LAYOUTS.find((l) => l.id === id);

const NUMERIC: ReadonlySet<FieldKey> = new Set(["count", "line", "total",
  "amount"]);

function fail(message: string): never {
  throw new PaymentError("LINES_DIFFER", message);
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function layoutDate(iso: string, d: DateFormat): string {
  const m = ISO.exec(iso);
  if (m === null) fail("The date is not YYYY-MM-DD");
  const [, y, mo, da] = m;
  return d === "YYYYMMDD" ? `${y}${mo}${da}`
    : d === "DD/MM/YYYY" ? `${da}/${mo}/${y}` : `${y}-${mo}-${da}`;
}

export function readLayoutDate(text: string, d: DateFormat): string {
  const m = d === "YYYYMMDD" ? /^(\d{4})(\d{2})(\d{2})$/.exec(text)
    : d === "DD/MM/YYYY" ? /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
      : ISO.exec(text);
  if (m === null) fail(`The date "${text}" is not ${d}`);
  return d === "DD/MM/YYYY" ? `${m[3]}-${m[2]}-${m[1]}`
    : `${m[1]}-${m[2]}-${m[3]}`;
}

export function layoutAmount(n: Fils, a: AmountFormat): string {
  if (n < 0n) fail("An amount is below zero");
  return a === "fils" ? n.toString()
    : `${(n / 100n).toString()}.${(n % 100n).toString().padStart(2, "0")}`;
}

export function readLayoutAmount(text: string, a: AmountFormat): Fils {
  const m = a === "fils" ? /^(\d+)$/.exec(text) : /^(\d+)\.(\d{2})$/
    .exec(text);
  if (m === null) fail(`The amount "${text}" is not ${a}`);
  return fils(a === "fils" ? BigInt(m[1]!)
    : BigInt(m[1]!) * 100n + BigInt(m[2]!));
}

/* eslint-disable no-control-regex */
const CONTROL = /[\u0000-\u001f\u007f]/g;
const HAS_CONTROL = /[\u0000-\u001f\u007f]/;

/** A name is free text: control characters and the separator become a
 * space, and it is cut to the field. Nothing else is changed. */
function cleanName(v: string, sep: string, width: number): string {
  const out = v.replace(CONTROL, " ");
  return (sep === "" ? out : out.split(sep).join(" ")).trim()
    .slice(0, width);
}

/** A key field (reference, account, code) is written as it is or
 * refused: it must fit and must not hold the separator. */
function cleanKey(k: FieldKey, v: string, sep: string, width: number)
  : string {
  if (v.length > width || HAS_CONTROL.test(v) || (sep !== "" &&
    v.includes(sep)) || (sep === "" && v !== v.trim())) {
    fail(`The ${k} "${v}" does not fit the layout`);
  }
  return v;
}

function writeRow(l: FileLayout, fields: readonly LayoutField[],
  value: (k: FieldKey) => string): string {
  const cells = fields.map((fd) => {
    const raw = value(fd.key);
    const v = fd.key === "name" ? cleanName(raw, l.separator, fd.width)
      : cleanKey(fd.key, raw, l.separator, fd.width);
    if (l.separator !== "") return v;
    return NUMERIC.has(fd.key) ? v.padStart(fd.width, "0")
      : v.padEnd(fd.width, " ");
  });
  return cells.join(l.separator);
}

function readRow(l: FileLayout, fields: readonly LayoutField[],
  row: string, no: number): Record<FieldKey, string> {
  const out = {} as Record<FieldKey, string>;
  if (l.separator === "") {
    const width = fields.reduce((a, fd) => a + fd.width, 0);
    if (row.length !== width) fail(`Row ${no} is not ${width} wide`);
    let at = 0;
    for (const fd of fields) {
      const cell = row.slice(at, at + fd.width);
      at += fd.width;
      out[fd.key] = NUMERIC.has(fd.key) ? cell.replace(/^0+(?=\d)/, "")
        : cell.trimEnd();
    }
    return out;
  }
  const cells = row.split(l.separator);
  if (cells.length !== fields.length) {
    fail(`Row ${no} has ${cells.length} fields, not ${fields.length}`);
  }
  fields.forEach((fd, i) => { out[fd.key] = cells[i]!; });
  return out;
}

const count = (n: number) => String(n);

/** A whole number read from a row, or a refusal. */
function int(text: string, what: string): number {
  if (!/^\d{1,9}$/.test(text)) fail(`The ${what} "${text}" is not whole`);
  return Number(text);
}

/** The payment file, header, one row per payment, footer. */
export function renderPayments(l: FileLayout, doc: PaymentDoc): string {
  const total = sumLines(doc.lines);
  const head = writeRow(l, l.header, (k) => k === "record" ? l.tags.header
    : k === "date" ? layoutDate(doc.date, l.dateFormat)
      : k === "batch" ? doc.batchId : count(doc.lines.length));
  const rows = doc.lines.map((p) => writeRow(l, l.payment, (k) =>
    k === "record" ? l.tags.payment : k === "line" ? count(p.line)
      : k === "reference" ? p.reference : k === "account" ? p.account
        : k === "name" ? p.name : layoutAmount(p.fils, l.amountFormat)));
  const foot = writeRow(l, l.footer, (k) => k === "record" ? l.tags.footer
    : k === "count" ? count(doc.lines.length)
      : layoutAmount(total, l.amountFormat));
  return [head, ...rows, foot].join("\n") + "\n";
}

/** The result file the same layout carries back. */
export function renderResult(l: FileLayout, doc: ResultDoc): string {
  const total = doc.lines.reduce((a, r) => add(a, r.fils), fils(0n));
  const head = writeRow(l, l.header, (k) => k === "record" ? l.tags.header
    : k === "date" ? layoutDate(doc.date, l.dateFormat)
      : k === "batch" ? doc.batchId : count(doc.lines.length));
  const rows = doc.lines.map((r) => writeRow(l, l.result, (k) =>
    k === "record" ? l.tags.result : k === "reference" ? r.reference
      : k === "account" ? r.account : k === "status"
        ? r.state.toUpperCase() : k === "code" ? r.code
          : layoutAmount(r.fils, l.amountFormat)));
  const foot = writeRow(l, l.footer, (k) => k === "record" ? l.tags.footer
    : k === "count" ? count(doc.lines.length)
      : layoutAmount(total, l.amountFormat));
  return [head, ...rows, foot].join("\n") + "\n";
}

interface Frame { date: string; batchId: string;
  rows: { no: number; text: string }[] }

/** Header and footer checked; the body rows handed back. */
function frame(l: FileLayout, text: string, tag: string,
  sum: (rows: Record<FieldKey, string>[]) => Fils,
  body: readonly LayoutField[]): Frame & { cells:
    Record<FieldKey, string>[] } {
  const all = text.split(/\r?\n/);
  if (all.at(-1) === "") all.pop();
  if (all.length < 2) fail("The file has no header and footer");
  const head = readRow(l, l.header, all[0]!, 1);
  const foot = readRow(l, l.footer, all.at(-1)!, all.length);
  if (head.record !== l.tags.header || foot.record !== l.tags.footer) {
    fail("The header or footer record type is wrong");
  }
  const rows = all.slice(1, -1).map((t, i) => ({ no: i + 2, text: t }));
  const cells = rows.map((r) => {
    const c = readRow(l, body, r.text, r.no);
    if (c.record !== tag) fail(`Row ${r.no} is not a ${tag} record`);
    return c;
  });
  const n = rows.length;
  if (int(head.count, "count") !== n || int(foot.count, "count") !== n) {
    fail("The header or footer count differs from the rows");
  }
  if (readLayoutAmount(foot.total, l.amountFormat) !== sum(cells)) {
    fail("The footer total differs from the rows");
  }
  return { date: readLayoutDate(head.date, l.dateFormat), batchId: head.batch,
    rows, cells };
}

const sumOf = (l: FileLayout) => (cells: Record<FieldKey, string>[]) =>
  cells.reduce((a, c) => add(a, readLayoutAmount(c.amount, l.amountFormat)),
    fils(0n));

/** Reads a payment file back; the purpose is the caller's. */
export function parsePayments(l: FileLayout, text: string,
  purpose: PaymentPurpose): PaymentDoc {
  const fr = frame(l, text, l.tags.payment, sumOf(l), l.payment);
  return { purpose, date: fr.date, batchId: fr.batchId,
    lines: fr.cells.map((c) => ({ line: int(c.line, "line"),
      reference: c.reference, account: c.account, name: c.name.trim(),
      fils: readLayoutAmount(c.amount, l.amountFormat) })) };
}

/** Reads a result file: each row paid or rejected with a code. */
export function parseResult(l: FileLayout, text: string): ResultDoc {
  const fr = frame(l, text, l.tags.result, sumOf(l), l.result);
  return { date: fr.date, batchId: fr.batchId, lines: fr.cells.map((c, i)
    : BankResultLine => {
    const st = c.status.toLowerCase();
    if (st !== "paid" && st !== "rejected") {
      fail(`Row ${fr.rows[i]!.no} has the status "${c.status}"`);
    }
    return { reference: c.reference, account: c.account,
      fils: readLayoutAmount(c.amount, l.amountFormat), state: st,
      code: st === "paid" ? "" : c.code };
  }) };
}
