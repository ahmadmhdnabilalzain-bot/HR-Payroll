import {
  balanceSheetDoc,
  cashDoc,
  closeDoc,
  dimensionDoc,
  docToRows,
  ledgerDoc,
  profitAndLossDoc,
  trialBalanceDoc,
  type DocFrame,
  type GlDocLine,
  type ReportDoc,
} from "@payroll/engine";
import type { ReportDocument, ReportId } from "@payroll/contract";
import { CodedError } from "../../coded-error";
import { toCsv } from "../../http/csv";
import { closeChecklist, type StatementLineSource } from "./close";
import {
  balanceSheet,
  byDimension,
  cashView,
  generalLedger,
  profitAndLoss,
  trialBalance,
  type GlLine,
} from "./read";
import type { ReportScope } from "./scope";

/** Everything any report's query may name (the document route's). */
export interface AnyQuery {
  from?: string | undefined;
  to?: string | undefined;
  asOf?: string | undefined;
  departmentId?: string | undefined;
  projectId?: string | undefined;
  businessLine?: string | undefined;
  accountCode?: string | undefined;
  dimension?: "department" | "project" | "business-line" | undefined;
  accounts?: string | undefined;
  period?: string | undefined;
}

/** The most lines a general-ledger file holds before it says it stops. */
export const EXPORT_LINE_CAP = 20_000;
const EXPORT_PAGE = 500;

const need = <T>(v: T | undefined, what: string): T => {
  if (v === undefined) {
    throw new CodedError("VALIDATION_FAILED", `${what} is required`);
  }
  return v;
};

async function frame(s: ReportScope, line: string): Promise<DocFrame> {
  const [e] = await s.tx.query<{ code: string; name: string }>(
    `SELECT code, name FROM ledger_entities
     WHERE company_id = $1 AND id = $2`, [s.p.companyId, s.p.entityId]);
  return { subtitle: `${e!.name} (${e!.code}), ${line}`,
    meta: [["Entity", e!.code], ["Ledger head", s.head.seq],
      ["Head hash", s.head.hash], ["Read at", s.now],
      ["Basis", s.mode === "sub-ledger"
        ? "Sub-ledger: the client's general ledger is the book of record"
        : "Books"]] };
}

const span = (from: string | null, to: string) =>
  `${from === null ? "from the start" : `from ${from}`} to ${to}`;

/** All pages of an account's lines, up to the export cap. */
async function allLines(s: ReportScope, q: AnyQuery) {
  const lines: GlLine[] = [];
  let after: string | undefined;
  let first;
  for (;;) {
    const page = await generalLedger(s, { ...q,
      accountCode: need(q.accountCode, "accountCode"), after,
      limit: EXPORT_PAGE });
    first ??= page;
    lines.push(...page.lines);
    if (page.next === null) return { first, lines, truncated: false };
    if (lines.length >= EXPORT_LINE_CAP) {
      return { first, lines, truncated: true };
    }
    after = page.next;
  }
}

/** The letterhead-ready document for one report, read at one head. */
export async function documentFor(s: ReportScope, report: ReportId,
  q: AnyQuery, lines?: StatementLineSource): Promise<ReportDoc> {
  switch (report) {
    case "trial-balance": {
      const r = await trialBalance(s, q);
      return trialBalanceDoc(await frame(s, span(r.from, r.to)), r);
    }
    case "general-ledger": {
      const { first, lines, truncated } = await allLines(s, q);
      const rows: GlDocLine[] = lines.map((l) => ({ date: l.postingDate,
        journal: `${l.series}-${l.number}`, sourceType: l.sourceType,
        debit: l.debit, credit: l.credit, balance: l.balance }));
      const last = lines[lines.length - 1];
      return ledgerDoc(await frame(s, span(first.from, first.to)),
        `${first.account.code} ${first.account.name}`, first.opening, rows,
        truncated ? last?.balance ?? null : first.closing, truncated);
    }
    case "by-dimension": {
      const d = await byDimension(s, { ...q,
        dimension: need(q.dimension, "dimension") });
      return dimensionDoc(await frame(s, span(d.from, d.to)), d.dimension,
        d, d.labels);
    }
    case "profit-and-loss": {
      const r = await profitAndLoss(s, q);
      return profitAndLossDoc(await frame(s, span(r.from, r.to)), r);
    }
    case "balance-sheet": {
      const r = await balanceSheet(s, q.asOf);
      return balanceSheetDoc(await frame(s, `as at ${r.asOf}`), r);
    }
    case "cash": {
      const r = await cashView(s, q);
      return cashDoc(await frame(s, span(r.from, r.to)), r);
    }
    case "close-checklist": {
      const r = await closeChecklist(s, need(q.period, "period"), lines);
      return closeDoc(await frame(s, `period ${r.period}`), r.items);
    }
  }
}

/** The document in its contract shape. */
export const asDocument = (d: ReportDoc): ReportDocument =>
  ({ ...d, letterhead: true });

/** The document as a CSV file (the writer guards formula cells). */
export function csvOfDoc(d: ReportDoc): string {
  const [head = [], ...rest] = docToRows(d);
  return toCsv(null, head, rest);
}
