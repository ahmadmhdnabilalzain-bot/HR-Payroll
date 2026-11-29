import {
  buildBalanceSheet,
  buildCashView,
  buildDimensionBreakdown,
  buildProfitAndLoss,
  buildTrialBalance,
  CASH_ACCOUNT_CODES,
  runLines,
  sumsBalance,
  type Amount,
  type BalanceSheet,
  type CashView,
  type DimensionBreakdown,
  type ProfitAndLoss,
  type TrialBalance,
} from "@payroll/engine";
import { CodedError } from "../../coded-error";
import {
  fromOf,
  hiddenExpr,
  LINES,
  Where,
  windowOf,
  type DimFilter,
  type ReportScope,
  type Window,
} from "./scope";
import {
  accountSums,
  dimensionLabels,
  dimensionSums,
  loadFacts,
  monthSums,
} from "./sums";

/** The ledger head and instant a report was read at. */
export interface Stamped {
  entityId: string;
  mode: "sub-ledger" | "books";
  snapshot: { chainSeq: number; headHash: string; readAt: string };
}

export const stampOf = (s: ReportScope): Stamped => ({
  entityId: s.p.entityId, mode: s.mode,
  snapshot: { chainSeq: s.head.seq, headHash: s.head.hash,
    readAt: s.now } });

export interface RangeQuery extends DimFilter {
  from?: string | undefined;
  to?: string | undefined;
}

export async function trialBalance(s: ReportScope, q: RangeQuery)
  : Promise<Stamped & { from: string | null; to: string } & TrialBalance> {
  const w = windowOf(s, q.from, q.to);
  const facts = await loadFacts(s);
  const sums = await accountSums(s, w, q);
  // A dimension filter leaves some lines out, and a side of a journal
  // with no department would then look unbalanced: read the whole
  // ledger for the balance flag.
  const filtered = q.departmentId !== undefined
    || q.projectId !== undefined || q.businessLine !== undefined;
  const whole = filtered ? await accountSums(s, w) : sums;
  return { ...stampOf(s), from: w.from, to: w.to,
    ...buildTrialBalance(facts, sums, s.canSeePay),
    balanced: sumsBalance(whole) };
}

export async function profitAndLoss(s: ReportScope, q: RangeQuery)
  : Promise<Stamped & { from: string | null; to: string } & ProfitAndLoss> {
  const w = windowOf(s, q.from, q.to);
  const facts = await loadFacts(s);
  const sums = await accountSums(s, w, q);
  return { ...stampOf(s), from: w.from, to: w.to,
    ...buildProfitAndLoss(facts, sums, s.canSeePay) };
}

export async function balanceSheet(s: ReportScope,
  asOf: string | undefined)
  : Promise<Stamped & { asOf: string; basis: "ledger-position" }
  & BalanceSheet> {
  const w = windowOf(s, undefined, asOf);
  const facts = await loadFacts(s);
  const sums = await accountSums(s, w);
  return { ...stampOf(s), asOf: w.to, basis: "ledger-position",
    ...buildBalanceSheet(facts, sums, s.canSeePay) };
}

export async function cashView(s: ReportScope, q: RangeQuery & {
  accounts?: string | undefined }): Promise<Stamped
  & { from: string | null; to: string } & CashView> {
  const w = windowOf(s, q.from, q.to);
  const codes = q.accounts === undefined ? [...CASH_ACCOUNT_CODES]
    : q.accounts.split(",");
  const facts = await loadFacts(s);
  const sums = await accountSums(s, w, {}, codes);
  const months = await monthSums(s, w, codes);
  return { ...stampOf(s), from: w.from, to: w.to,
    ...buildCashView(facts.filter((f) => codes.includes(f.code)), sums,
      months, s.canSeePay) };
}

export interface DimensionResult extends Stamped, DimensionBreakdown {
  dimension: "department" | "project" | "business-line";
  accountCode: string | null;
  from: string | null;
  to: string;
  labels: { key: string | null; label: string | null }[];
}

export async function byDimension(s: ReportScope, q: RangeQuery & {
  dimension: DimensionResult["dimension"];
  accountCode?: string | undefined }): Promise<DimensionResult> {
  const w = windowOf(s, q.from, q.to);
  const groups = await dimensionSums(s, w, q.dimension, q.accountCode);
  const labels = await dimensionLabels(s, q.dimension,
    groups.map((g) => g.key));
  return { ...stampOf(s), dimension: q.dimension,
    accountCode: q.accountCode ?? null, from: w.from, to: w.to, labels,
    ...buildDimensionBreakdown(groups) };
}

/** One page of one account's lines, with the running balance. */
export interface GeneralLedgerResult extends Stamped {
  account: { code: string; name: string; nameAr: string;
    type: string; accountClass: string };
  from: string | null;
  to: string;
  opening: Amount;
  closing: Amount;
  lines: GlLine[];
  next: string | null;
}

export interface GlLine {
  journalId: string;
  series: string;
  number: number;
  lineNo: number;
  postingDate: string;
  sourceType: string;
  sourceId: string;
  debit: Amount;
  credit: Amount;
  balance: Amount;
  departmentId: string | null;
  projectId: string | null;
  businessLine: string | null;
  taxCode: string | null;
  masked: boolean;
}

interface LineRow {
  jid: string;
  series: string;
  number: string;
  pd: string;
  seq: string;
  line_no: number;
  source_type: string;
  source_id: string;
  debit: string;
  credit: string;
  department_id: string | null;
  project_id: string | null;
  business_line: string | null;
  tax_code: string | null;
  hidden: boolean;
}

const CURSOR = /^(.{10})\|(\d+)\|(\d+)$/;

/** Opening: before the window, or before the page's first line. */
async function pageOpening(s: ReportScope, code: string, w: Window,
  dims: DimFilter, cursor: string | undefined): Promise<Amount> {
  const q = new Where(s).dims(dims);
  q.add((r) => `l.account_code = ${r}`, code);
  if (cursor === undefined) {
    q.add((r) => `j.posting_date < ${r}::date`, fromOf(w));
  } else {
    const m = CURSOR.exec(cursor)!;
    q.args.push(m[1], m[2], m[3]);
    const n = q.args.length;
    q.raw(`(j.posting_date, j.chain_seq, l.line_no) <=
      ($${n - 2}::date, $${n - 1}::bigint, $${n}::int)`);
  }
  const [r] = await s.tx.query<{ n: string; m: string }>(
    `SELECT COALESCE(sum(l.debit - l.credit), 0)::text AS n,
       count(*) FILTER (WHERE ${hiddenExpr(s)})::text AS m
     FROM ${LINES} WHERE ${q.sql}`, q.args);
  return Number(r!.m) > 0 ? null : BigInt(r!.n);
}

async function closingOf(s: ReportScope, code: string, w: Window,
  dims: DimFilter): Promise<Amount> {
  const q = new Where(s).dims(dims);
  q.add((r) => `l.account_code = ${r}`, code);
  q.add((r) => `j.posting_date <= ${r}::date`, w.to);
  const [r] = await s.tx.query<{ n: string; m: string }>(
    `SELECT COALESCE(sum(l.debit - l.credit), 0)::text AS n,
       count(*) FILTER (WHERE ${hiddenExpr(s)})::text AS m
     FROM ${LINES} WHERE ${q.sql}`, q.args);
  return Number(r!.m) > 0 ? null : BigInt(r!.n);
}

export interface GlQuery extends RangeQuery {
  accountCode: string;
  after?: string | undefined;
  limit?: number | undefined;
}

export const GL_PAGE = 200;

export async function generalLedger(s: ReportScope, q: GlQuery)
  : Promise<GeneralLedgerResult> {
  const facts = await loadFacts(s);
  const fact = facts.find((f) => f.code === q.accountCode);
  if (fact === undefined) {
    throw new CodedError("ACCOUNT_NOT_FOUND", "No such account");
  }
  const w = windowOf(s, q.from, q.to);
  const limit = q.limit ?? GL_PAGE;
  const where = new Where(s).dims(q);
  where.add((r) => `l.account_code = ${r}`, q.accountCode);
  where.add((r) => `j.posting_date >= ${r}::date`, fromOf(w));
  where.add((r) => `j.posting_date <= ${r}::date`, w.to);
  if (q.after !== undefined) {
    const m = CURSOR.exec(q.after);
    if (m === null) throw new CodedError("VALIDATION_FAILED", "Bad cursor");
    where.args.push(m[1], m[2], m[3]);
    const n = where.args.length;
    where.raw(`(j.posting_date, j.chain_seq, l.line_no) >
      ($${n - 2}::date, $${n - 1}::bigint, $${n}::int)`);
  }
  where.args.push(limit + 1);
  const rows = await s.tx.query<LineRow>(
    `SELECT j.id AS jid, j.series, j.number::text AS number,
       j.posting_date::text AS pd, j.chain_seq::text AS seq, l.line_no,
       l.source_type, l.source_id, l.debit::text AS debit,
       l.credit::text AS credit, l.department_id::text AS department_id,
       l.project_id::text AS project_id, l.business_line, l.tax_code,
       ${hiddenExpr(s)} AS hidden
     FROM ${LINES} WHERE ${where.sql}
     ORDER BY j.posting_date, j.chain_seq, l.line_no
     LIMIT $${where.args.length}`, where.args);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  const opening = await pageOpening(s, q.accountCode, w, q, q.after);
  const run = runLines(opening, page.map((r) => ({ debit: BigInt(r.debit),
    credit: BigInt(r.credit), hidden: r.hidden })));
  return { ...stampOf(s), account: { code: fact.code, name: fact.name,
    nameAr: fact.nameAr, type: fact.type, accountClass: fact.accountClass },
  from: w.from, to: w.to, opening,
  closing: await closingOf(s, q.accountCode, w, q),
  lines: page.map((r, i) => ({ journalId: r.jid, series: r.series,
    number: Number(r.number), lineNo: r.line_no, postingDate: r.pd,
    sourceType: r.source_type, sourceId: r.source_id,
    debit: run[i]!.debit, credit: run[i]!.credit,
    balance: run[i]!.balance, departmentId: r.department_id,
    projectId: r.project_id, businessLine: r.business_line,
    taxCode: r.tax_code, masked: run[i]!.masked })),
  next: rows.length > limit && last !== undefined
    ? `${last.pd}|${last.seq}|${last.line_no}` : null };
}

