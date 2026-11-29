import type { Fils } from "@payroll/engine";
import type { Cell } from "../lib/csv";
import type { PdfDoc } from "../pdf";
import type {
  BankStatement,
  ReconResult,
  ReconRow,
  ResolutionKind,
} from "../demo/data/recon-types";
import { SalaryFile } from "../tenant/say";

/**
 * The reconciliation statement as data: one builder for the PDF (on
 * the demo letterhead through the PdfDoc engine) and the CSV, so the
 * file and the screen show the same figures. Amounts go in as
 * `{ fils }` cells, which the PDF engine masks while amounts are
 * hidden; any amount inside a sentence is masked by `mask`.
 */
export interface DocInput {
  label: string;
  result: ReconResult;
  statement: BankStatement;
  classWord: Record<string, string>;
  resolutionWord: Record<ResolutionKind, string>;
  /** The viewer's masker for text that holds an amount. */
  mask(text: string): string;
  who: (id: string) => string;
  preparedBy: string | null;
  signed: { by: string; role: string; on: string } | null;
  /** "27 October 2026" style date text. */
  date: (iso: string) => string;
  /** Statement file and when HR loaded it. */
  file: string;
}

const fils = (f: Fils): Cell => ({ fils: f });

const rowCells = (r: ReconRow, i: DocInput): Cell[] => [
  r.line === null ? "" : i.date(r.line.date),
  r.line === null ? "Not on the statement" : r.line.narrative,
  r.line === null ? "" : r.line.reference,
  r.line === null ? "" : fils(r.line.amount),
  r.item === null ? "Not in the payroll" : r.item.name,
  r.item === null ? "" : fils(r.item.amount),
  r.control ? SalaryFile() : i.classWord[r.klass] ?? "",
];

const HEAD = ["Date", "Bank statement", "Reference", "Amount", "Payroll",
  "Expected", "Result"];

/** The rows of the CSV file, the PDF table's twin. */
export function csvRows(i: DocInput): Cell[][] {
  return [HEAD, ...i.result.rows.map((r) => rowCells(r, i))];
}

export function reconDoc(i: DocInput): PdfDoc {
  const t = i.result.totals;
  const c = i.result.counts;
  const open = i.result.exceptions.filter((e) => e.resolution === null);
  const carried = i.result.exceptions.filter((e) =>
    e.resolution?.kind === "carry" || e.resolution?.kind === "raised");
  return { kind: "statement", landscape: true,
    title: "Bank reconciliation statement", subtitle: i.label,
    meta: [["Statement file", i.file],
      ["Account", i.statement.account],
      ["Period", `${i.date(i.statement.from)} to ${i.date(i.statement.to)}`],
      ["Prepared by", i.preparedBy ?? "Not yet prepared"]],
    sections: [
      { heading: "Summary", kvs: [
        ["Opening balance", fils(i.statement.opening)],
        ["Payroll expected", fils(t.expected)],
        ["Bank shows", fils(t.bank)],
        ["Difference", fils(t.difference)],
        ["Difference explained", fils(t.explained)],
        ["Difference unexplained", fils(t.unexplained)],
        ["Lines matched", `${String(c.matched)} of ${String(c.lines)}`],
        ["Exceptions open", `${String(open.length)} of ${
          String(c.exceptions)}`]] },
      { heading: "Exceptions", table: {
        columns: ["Kind", "What", "Since", "Difference", "Settled by"],
        align: ["start", "start", "start", "end", "start"],
        rows: i.result.exceptions.map((e): Cell[] => [
          i.classWord[e.klass] ?? "", i.mask(e.title), i.date(e.since),
          fils(e.difference), e.resolution === null ? "Open"
            : `${i.resolutionWord[e.resolution.kind]}${e.resolution.auto
              !== undefined ? " (by a rule)" : ""}`]) } },
      ...(carried.length === 0 ? [] : [{ heading: "Carried forward",
        paragraphs: carried.map((e) => i.mask(`${e.title}: ${e.why}`)) }]),
      { heading: "Statement against payroll", table: {
        columns: HEAD, align: ["start", "start", "start", "end", "start",
          "end", "start"],
        rows: i.result.rows.map((r) => rowCells(r, i)) } },
    ],
    ...(i.signed === null ? {} : { signers: [{ name: i.who(i.signed.by),
      role: "General manager", signedOn: i.signed.on, stamp: true }] }) };
}
