import { formatLedgerMoney, ledgerFils } from "./money";
import type { CashView } from "./report-cash";
import type { CheckItem } from "./report-close";
import type { DimensionBreakdown } from "./report-lines";
import type {
  BalanceSheet,
  ProfitAndLoss,
  StatementSection,
} from "./report-statements";
import type { TrialBalance } from "./report-trial";
import type { Amount } from "./report-types";

/**
 * Letterhead-ready documents for the reports (spec 3.13): plain data a
 * PDF or Excel writer lays out, the shape of the web's `PdfDoc`. A
 * money cell holds a non-negative amount or null (withheld), never a
 * minus sign, so the CSV writer cannot mistake it for a formula: a
 * signed figure goes in a debit and a credit column, or with a "Reverse"
 * note. The word "Hidden" is the writer's to show for a null.
 */
export type DocCell = string | number | { amount: string | null };

export interface DocTable {
  columns: string[];
  rows: DocCell[][];
  align?: ("start" | "end")[];
  total?: DocCell[];
}

export interface DocSection {
  heading?: string;
  paragraphs?: string[];
  table?: DocTable;
  kvs?: [string, DocCell][];
}

export interface ReportDoc {
  kind: "report" | "statement" | "list";
  title: string;
  titleAr: string;
  subtitle: string;
  meta: [string, DocCell][];
  sections: DocSection[];
  landscape: boolean;
}

/** What every document shares: who and when, and the chain footer. */
export interface DocFrame {
  subtitle: string;
  meta: [string, DocCell][];
}

const wire = (f: bigint): string => formatLedgerMoney(ledgerFils(f));
const cell = (a: Amount): DocCell =>
  ({ amount: a === null ? null : wire(a < 0n ? -a : a) });
const zero: DocCell = { amount: "0.00" };

/** A signed net (debit minus credit) as a debit cell and a credit cell. */
function drCr(a: Amount): [DocCell, DocCell] {
  if (a === null) return [cell(null), cell(null)];
  return a >= 0n ? [cell(a), zero] : [zero, cell(a)];
}

const END = "end" as const;
const START = "start" as const;

const head = (title: string, titleAr: string, f: DocFrame,
  kind: ReportDoc["kind"], landscape: boolean): Omit<ReportDoc,
  "sections"> => ({ kind, title, titleAr, subtitle: f.subtitle,
  meta: f.meta, landscape });

export function trialBalanceDoc(f: DocFrame, t: TrialBalance): ReportDoc {
  const line = (code: string, name: string, v: {
    opening: Amount; debit: Amount; credit: Amount; closing: Amount }) =>
    [code, name, ...drCr(v.opening), cell(v.debit), cell(v.credit),
      ...drCr(v.closing)];
  return { ...head("Trial balance", "ميزان المراجعة", f, "report", true),
    sections: [{ table: {
      columns: ["Account", "Name", "Opening Dr", "Opening Cr", "Debit",
        "Credit", "Closing Dr", "Closing Cr"],
      align: [START, START, END, END, END, END, END, END],
      rows: t.rows.map((r) => line(r.accountCode ?? "", r.name, r)),
      total: line("", "Total", t.totals) } },
    { paragraphs: [t.balanced
      ? "Debits equal credits over the whole ledger."
      : "Debits do not equal credits over the whole ledger: it needs a " +
        "look."] }] };
}

function statementTable(s: StatementSection, total: string): DocTable {
  const note = (a: Amount) => a !== null && a < 0n ? "Reverse" : "";
  return { columns: ["Account", "Name", "Amount", "Note"],
    align: [START, START, END, START],
    rows: s.rows.map((r) => [r.accountCode ?? "", r.name, cell(r.amount),
      note(r.amount)]),
    total: ["", total, cell(s.total), note(s.total)] };
}

export function profitAndLossDoc(f: DocFrame, p: ProfitAndLoss)
  : ReportDoc {
  return { ...head("Profit and loss", "الأرباح والخسائر", f, "statement",
    false), sections: [
    { heading: "Income", table: statementTable(p.income, "Total income") },
    { heading: "Expenses",
      table: statementTable(p.expenses, "Total expenses") },
    { kvs: [["Result", cell(p.result)],
      ["Result is a loss", p.result === null ? ""
        : p.result < 0n ? "Yes" : "No"]] }] };
}

export function balanceSheetDoc(f: DocFrame, b: BalanceSheet): ReportDoc {
  return { ...head("Balance sheet", "الميزانية العمومية", f, "statement",
    false), sections: [
    { heading: "Assets", table: statementTable(b.assets, "Total assets") },
    { heading: "Liabilities",
      table: statementTable(b.liabilities, "Total liabilities") },
    { heading: "Equity", table: statementTable(b.equity, "Total equity") },
    { kvs: [["Result to date", cell(b.resultToDate)],
      ["Liabilities, equity and result", cell(b.liabilitiesAndEquity)]],
    paragraphs: ["Nothing books a closing entry, so the result to date " +
      "is computed here, from income and expense."] }] };
}

export function cashDoc(f: DocFrame, c: CashView): ReportDoc {
  const row = (name: string, r: { opening: Amount; inflow: Amount;
    outflow: Amount; closing: Amount }) => [name, ...drCr(r.opening),
    cell(r.inflow), cell(r.outflow), ...drCr(r.closing)];
  return { ...head("Cash view", "عرض النقد", f, "report", true),
    sections: [
      { heading: "Accounts", table: {
        columns: ["Account", "Opening Dr", "Opening Cr", "In", "Out",
          "Closing Dr", "Closing Cr"],
        align: [START, END, END, END, END, END, END],
        rows: c.accounts.map((r) => row(`${r.accountCode ?? ""} ${r.name}`
          .trim(), r)),
        total: row("Total", c.totals) } },
      { heading: "By month", table: { columns: ["Month", "In", "Out",
        "Net Dr", "Net Cr"], align: [START, END, END, END, END],
      rows: c.months.map((m) => [m.period, cell(m.inflow),
        cell(m.outflow), ...drCr(m.net)]) } }] };
}

export interface GlDocLine {
  date: string;
  journal: string;
  sourceType: string;
  debit: Amount;
  credit: Amount;
  balance: Amount;
}

export function ledgerDoc(f: DocFrame, account: string,
  opening: Amount, lines: readonly GlDocLine[], closing: Amount,
  truncated: boolean): ReportDoc {
  return { ...head("General ledger", "دفتر الأستاذ العام", f, "report",
    true), sections: [{ heading: account, table: {
    columns: ["Posted", "Journal", "Source", "Debit", "Credit", "Balance Dr",
      "Balance Cr"],
    align: [START, START, START, END, END, END, END],
    rows: [["", "Opening", "", "", "", ...drCr(opening)],
      ...lines.map((l): DocCell[] => [l.date, l.journal, l.sourceType,
        cell(l.debit), cell(l.credit), ...drCr(l.balance)])],
    total: ["", "Closing", "", "", "", ...drCr(closing)] } },
  ...(truncated ? [{ paragraphs: ["The list stops at the export limit."] }]
    : [])] };
}

export interface DimensionLabelled {
  key: string | null;
  label: string | null;
}

export function dimensionDoc(f: DocFrame, dimension: string,
  d: DimensionBreakdown, labels: readonly DimensionLabelled[]): ReportDoc {
  const nameOf = (k: string | null) => k === null ? "Not assigned"
    : labels.find((l) => l.key === k)?.label ?? k;
  return { ...head(`By ${dimension}`, "حسب البعد", f, "report", false),
    sections: [{ table: { columns: ["Value", "Debit", "Credit", "Net Dr",
      "Net Cr"], align: [START, END, END, END, END],
    rows: d.rows.map((r) => [nameOf(r.key), cell(r.debit), cell(r.credit),
      ...drCr(r.net)]),
    total: ["Total", cell(d.totals.debit), cell(d.totals.credit),
      ...drCr(d.totals.net)] } }] };
}

const STATUS_WORD = { ok: "Clear", attention: "Needs a look",
  unavailable: "Not available", "not-applicable": "Not applicable" } as const;

export function closeDoc(f: DocFrame, items: readonly CheckItem[])
  : ReportDoc {
  return { ...head("Period close checklist", "قائمة إغلاق الفترة", f,
    "list", false), sections: [{ table: { columns: ["Item", "Status",
    "Count", "Note"], align: [START, START, END, START],
  rows: items.map((i) => [i.id, STATUS_WORD[i.status],
    i.count === null ? "" : i.count, i.detail ?? ""]) } }] };
}

const text = (c: DocCell): string => typeof c === "string" ? c
  : typeof c === "number" ? String(c) : c.amount ?? "";

/** A document as CSV rows: each table's heading, columns and rows. */
export function docToRows(d: ReportDoc): string[][] {
  const out: string[][] = [[d.title], ...d.meta.map(([k, v]) =>
    [k, text(v)])];
  for (const s of d.sections) {
    out.push([]);
    if (s.heading !== undefined) out.push([s.heading]);
    for (const [k, v] of s.kvs ?? []) out.push([k, text(v)]);
    for (const p of s.paragraphs ?? []) out.push([p]);
    if (s.table !== undefined) {
      out.push(s.table.columns);
      for (const r of s.table.rows) out.push(r.map(text));
      if (s.table.total !== undefined) out.push(s.table.total.map(text));
    }
  }
  return out;
}
