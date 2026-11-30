import { fils, type Fils } from "@payroll/engine";
import { parseAmountInput } from "../../i18n/amount-input";
import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import type { BalanceReading, Receivable, ReceivablesReading }
  from "./port";

export { IDEA };

/** The forecast shows pay and the bank: HR and the General manager. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export const DEFAULT_RUNS = 3;
export const MAX_RUNS = 6;

const pad = (n: number): string => String(n).padStart(2, "0");

/** The same day of the month `n` months on, held to the month's end. */
export function monthsOn(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const idx = y * 12 + (m - 1) + n;
  const yy = Math.floor(idx / 12);
  const mm = (idx % 12) + 1;
  const leap = (yy % 4 === 0 && yy % 100 !== 0) || yy % 400 === 0;
  const last = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][mm - 1]!;
  return `${String(yy)}-${pad(mm)}-${pad(Math.min(d, last))}`;
}

/**
 * The next pay dates: the pay calendar's payday while it is still
 * ahead (or today), then the same day of each following month. The
 * calendar dates are the sample's planned dates, not legal deadlines.
 */
export function payDates(payday: string, asOf: string, runs: number)
  : string[] {
  const n = Math.max(1, Math.min(MAX_RUNS, Math.trunc(runs)));
  let k = 0;
  while (monthsOn(payday, k) < asOf) k += 1;
  return Array.from({ length: n }, (_x, i) => monthsOn(payday, k + i));
}

/** The company's alert margin, or null while none was typed in. */
export function marginOf(s: DeskSlice): Fils | null {
  const e = lastEntry(s, IDEA, "margin-set", "margin");
  const v = e?.data["fils"];
  return typeof v === "number" ? fils(BigInt(v)) : null;
}

/** AED text into fils, or null when it is not an amount. */
export function parseMargin(text: string): Fils | null {
  const t = text.trim().replace(/,/g, "");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(t)) return null;
  try { return parseAmountInput(t); } catch { return null; }
}

export interface Run {
  index: number;
  date: string;
  need: Fils;
  /** "file": the current run's own file; "assumed": a later date. */
  needBasis: "file" | "assumed";
  receipts: readonly Receivable[];
  receiptsTotal: Fils;
  /** Receipts up to and including this date. */
  receiptsThrough: Fils;
  /** Salary files of the earlier pay dates. */
  filesBefore: Fils;
  before: Fils;
  cover: Fils;
  margin: Fils;
  /** What is missing to reach the margin; 0 when cover is enough. */
  short: Fils;
  state: "covered" | "short";
  booked: boolean;
  taskId: string | null;
}

export interface Forecast {
  asOf: string;
  balance: Fils;
  balanceAsOf: string;
  margin: Fils;
  marginSet: boolean;
  runs: Run[];
}

const sum = (xs: readonly Fils[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

/**
 * The next pay dates against the bank balance and the receipts
 * expected before each. Cash before a file is the balance, plus the
 * receipts due up to that date, less the files of the earlier pay
 * dates; cover is that less this file. A date is short when cover is
 * under the company's margin. Nothing is paid, moved or changed: the
 * file amount is read from the current run and repeated for later
 * dates. The readings come in as arguments, so a test passes another
 * adapter. Pure: no clock.
 */
export function forecast(c: DeskCtx, bal: BalanceReading,
  rec: ReceivablesReading, s: DeskSlice, runs = DEFAULT_RUNS): Forecast {
  const cal = c.d.payCalendar();
  const file = c.d.headline().sifTotalFils;
  const margin = marginOf(s);
  const m = margin ?? fils(0n);
  const dates = payDates(cal.payday, c.asOf, runs);
  const out: Run[] = [];
  let prevDate: string | null = null;
  let through = 0n;
  dates.forEach((date, index) => {
    const here = rec.items.filter((r) => r.due <= date &&
      (prevDate === null || r.due > prevDate));
    const total = sum(here.map((r) => r.amount));
    through += total;
    const filesBefore = sum(out.map((r) => r.need));
    const before = fils(bal.balance + through - filesBefore);
    const cover = fils(before - file);
    const booked = lastEntry(s, IDEA, "cash-book", date);
    out.push({ index, date, need: file,
      needBasis: index === 0 && date === cal.payday ? "file" : "assumed",
      receipts: here, receiptsTotal: total, receiptsThrough: fils(through),
      filesBefore, before, cover, margin: m,
      short: cover < m ? fils(m - cover) : fils(0n),
      state: cover < m ? "short" : "covered",
      booked: booked !== null,
      taskId: booked === null ? null : String(booked.data["taskId"]) });
    prevDate = date;
  });
  return { asOf: c.asOf, balance: bal.balance, balanceAsOf: bal.asOf,
    margin: m, marginSet: margin !== null, runs: out };
}

export const shortRuns = (f: Forecast): Run[] =>
  f.runs.filter((r) => r.state === "short");

/** One line of an explanation: a word key, its values, an amount. The
 * view writes the words and shows the amount through <Money/>. */
export interface ExLine {
  key: string;
  vars?: Record<string, string>;
  fils?: Fils;
  /** Marks the result line. */
  total?: boolean;
}

export interface Explain {
  /** The result's heading word key. */
  title: string;
  lines: ExLine[];
  /** The rule and basis, as word keys. */
  rules: string[];
}

export type Pick = { kind: "balance" } | { kind: "margin" } |
  { kind: "need" | "receipts" | "before" | "cover"; run: number };

/** The arithmetic behind any figure on the page, line by line. */
export function explainOf(f: Forecast, p: Pick): Explain {
  if (p.kind === "balance") {
    return { title: "ex.balance", rules: ["ex.balRule", "ex.asRead"],
      lines: [{ key: "ex.balRead", vars: { date: f.balanceAsOf },
        fils: f.balance, total: true }] };
  }
  if (p.kind === "margin") {
    return { title: "ex.margin", rules: ["ex.marginRule", "ex.asRead"],
      lines: [{ key: f.marginSet ? "ex.marginSet" : "ex.marginNone",
        fils: f.margin, total: true }] };
  }
  const r = f.runs[p.run];
  if (r === undefined) return { title: "ex.balance", lines: [], rules: [] };
  if (p.kind === "need") {
    return { title: "need", rules: ["ex.needRule", "ex.asRead"],
      lines: [{ key: r.needBasis === "file" ? "ex.needFile"
        : "ex.needAssumed", fils: r.need, total: true }] };
  }
  if (p.kind === "receipts") {
    return { title: "receipts", rules: ["ex.recRule", "ex.asRead"],
      lines: [...(r.receipts.length === 0 ? [{ key: "ex.recNone" }]
        : r.receipts.map((x) => ({ key: "ex.rec",
          vars: { doc: x.id, date: x.due }, fils: x.amount }))),
      { key: "ex.recTotal", fils: r.receiptsTotal, total: true }] };
  }
  if (p.kind === "before") {
    return { title: "before", rules: ["ex.beforeRule", "ex.asRead"],
      lines: [{ key: "ex.balStart", fils: f.balance },
        { key: "ex.recThrough", fils: r.receiptsThrough },
        { key: "ex.filesBefore", fils: r.filesBefore },
        { key: "ex.beforeTotal", fils: r.before, total: true }] };
  }
  return { title: "cover", rules: ["ex.coverRule", "ex.asRead"],
    lines: [{ key: "ex.coverBefore", fils: r.before },
      { key: "ex.coverLess", fils: r.need },
      { key: "ex.coverTotal", fils: r.cover, total: true },
      { key: "ex.coverMargin", fils: r.margin },
      ...(r.state === "short" ? [{ key: "ex.coverShort", fils: r.short }]
        : []),
      { key: r.state === "short" ? "ex.verdictShort" : "ex.verdictOk" }] };
}
