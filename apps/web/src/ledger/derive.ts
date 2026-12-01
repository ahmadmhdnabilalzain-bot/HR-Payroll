import {
  buildTrialBalance,
  checkBalanced,
  EngineError,
  evaluateRule,
  EXPENSE_CLAIM_RULE,
  EXPENSE_PAID_RULE,
  expenseClaimPosting,
  expensePaidEvent,
  ledgerFils,
  ledgerSum,
  LEDGER_ZERO,
  periodOf,
  placePosting,
  swapSides,
  type AccountSums,
  type LedgerFils,
  type PeriodStatus,
  type PostingGroup,
  type PostingTerm,
  type TrialBalance,
} from "@payroll/engine";
import { accountsFor, cashAccount, factsOf, type Mode } from "./accounts";
import type { ClaimIn } from "./claims";
import { overridesFor } from "./mapLog";
import { PAY_RULE, SETTLE_RULE } from "./matrix";
import { statusesOf, type Why } from "./periods";
import type { LedgerEvent, PayLineIn } from "./state";

export type { PayLineIn };

/**
 * The ledger, worked out. Nothing is stored here: the journals are the
 * demo's own events (the pay run signed off, the pay file marked as
 * paid, the statement matched, a settlement signed off) put through the
 * posting rules of the engine, plus what people did in the ledger's own
 * log (manual journals, reversals). Take an event back and its journal
 * goes with it, because the source is what makes it. The one rule the
 * system never breaks: every journal passes the engine's balance check
 * before it counts, so the trial balance always balances.
 *
 * Pure: the lazy chunks (the payroll journal, the settlements) come in
 * as arguments, so a test can build a ledger without a screen.
 */
export interface SettlementIn {
  employeeId: string;
  name: string;
  gratuity: bigint;
  leavePay: bigint;
  total: bigint;
  agreed: boolean;
}

export interface ReconIn {
  loaded: boolean;
  signed: boolean;
  /** The pay file against its debit on the statement. */
  file: { expected: bigint; debit: bigint; difference: bigint } | null;
}

export interface Sources {
  today: string;
  mode: Mode;
  /** The pay month being run, "YYYY-MM". */
  run: string;
  runSigned: boolean;
  payLines: readonly PayLineIn[] | null;
  /** People paid, by department name. */
  headcounts: ReadonlyMap<string, number>;
  settlements: readonly SettlementIn[];
  /** The claims signed off so far (claims.ts). */
  claims: readonly ClaimIn[];
  recon: ReconIn;
  log: readonly LedgerEvent[];
  /** Net pay the institution returned in the file's result: it stays
   * payable, so the file's clearing journal leaves it out (24bf). */
  rejected?: bigint;
  /** Journals for Other payments, "Not a payroll" (otherpay/events). */
  others?: readonly OtherPosting[];
  /** Journals for booked bills and paid proposals (ledger/supplier). */
  supplier?: readonly SupplierPosting[];
  /** The gratuity accrual of the signed-off run (gratacc). Left out
   * while the client's posting setting is off: nothing changes then. */
  gratuity?: readonly AccrualPosting[];
  /** Journals of the books modules: sales, stock, fixed assets
   * (ledger/books.ts). One journal per event, posted once. */
  books?: readonly BooksPosting[];
  /** The demo opening journals (ledger/books.ts): the sample
   * company's seeded history, so the books are never empty. */
  opening?: readonly OpeningPosting[];
}

/** An accrual journal: plain lines that keep their department. */
export interface AccrualPosting extends Omit<OtherPosting, "lines"> {
  lines: readonly { account: string; debit: bigint; credit: bigint;
    department: string | null }[];
}

/** A journal a books module asks for: plain lines, balanced. */
export interface BooksPosting extends OtherPosting {
  source: "sales" | "register" | "stock" | "assets" | "purchase" | "pos";
  /** The module's own rule id, kept on the journal for the trace. */
  ruleId: string;
  /** History (the sales register): posts at its own date, as the demo
   * opening does, so a closed month keeps the journal it was booked in
   * and no lock moves it. Live events leave this unset. */
  history?: boolean;
}

/** The same shape: plain lines, balanced, with the step's date. */
export type SupplierPosting = OtherPosting;

/** The part of the sample company an opening journal brings in. */
export type OpeningPart = "sales" | "supplier" | "stock" | "assets" |
  "purchase";

/** The parts the opening brings in, in the order they are listed. */
export const OPENING_PARTS: readonly OpeningPart[] = ["sales", "supplier",
  "purchase", "stock", "assets"];

/**
 * A DEMO OPENING journal (ledger/books.ts, G2): the sample company's
 * history from before the ledger's window, brought into the books so the
 * sub-ledgers tie to them. Posted at its own date, never moved by the
 * period locks (it is history), and labelled "Demo opening" everywhere.
 */
export interface OpeningPosting extends OtherPosting {
  part: OpeningPart;
  ruleId: string;
}

/** One journal an Other payment asks for: plain lines, balanced. */
export interface OtherPosting {
  id: string;
  /** ISO date of the step (signed off, or paid). */
  date: string;
  by: string;
  detail: string;
  lines: readonly { account: string; debit: bigint; credit: bigint }[];
}

export interface JLine {
  no: number;
  account: string;
  debit: LedgerFils;
  credit: LedgerFils;
  department: string | null;
  note: string;
}

export type Origin = "system" | "manual" | "reversal";
export type SourceKey = "pay-run" | "salary-file" | "stmt-match" |
  "final-settlement" | "expense-claim" | "expense-paid" | "manual" |
  "reversal" | "other-payment" | "supplier" | "gratuity-accrual" |
  "sales" | "register" | "stock" | "assets" | "purchase" | "pos" |
  "opening";

export interface Journal {
  id: string;
  series: string;
  /** "PR-0001": gapless in its series. */
  number: string;
  origin: Origin;
  source: SourceKey;
  /** The source's own words: a leaver's name, a memo. */
  detail: string;
  entryDate: string;
  postingDate: string;
  period: string;
  /** The month the event belonged to, when it moved. */
  originalPeriod: string | null;
  memo: string;
  reason: string | null;
  preparedBy: string | null;
  signedBy: string | null;
  postedBy: string | null;
  reverses: string | null;
  reversedBy: string | null;
  ruleId: string | null;
  ruleVersion: number | null;
  lines: JLine[];
  total: LedgerFils;
  /** True when small departments were rolled up into the company. */
  rolledUp: boolean;
  /** Findings of the expense map for a claim journal (codes). */
  flags?: readonly string[];
}

export type WaitingWhy = "run-unsigned" | "file-unpaid" | "no-statement" |
  "file-differs" | "none-agreed" | "no-map" | "no-run-entry" |
  "no-claims";

export interface Standing {
  event: SourceKey;
  posted: number;
  waiting: WaitingWhy | null;
}

export interface Exception {
  id: string;
  why: Why;
  detail: string;
}

export interface Ledger {
  journals: Journal[];
  byId: ReadonlyMap<string, Journal>;
  standing: Standing[];
  exceptions: Exception[];
}

const SERIES = { manual: "MJ", reversal: "RV", file: "PF", stmt: "BM",
  other: "OP", supplier: "AP", gratuity: "GA", sales: "SI", register: "SR",
  stock: "IM",
  assets: "FA", purchase: "GR", pos: "PS", opening: "OB" };

const TERM_OF_DEBIT: readonly [RegExp, PostingTerm][] = [
  [/^basic salary$|^back pay/i, "earnings.basic"],
  [/^housing allowance$|^transport allowance$/i,
    "earnings.housing-transport"],
  [/^phone allowance$|allowance/i, "earnings.other-allowances"],
  [/^overtime$/i, "earnings.overtime"],
];

/** The posting term of one line of the payroll journal report. */
export function termOfLine(l: PayLineIn): PostingTerm {
  if (l.side === "debit") {
    const what = l.account.replace(/^Salary cost:\s*/i, "");
    return TERM_OF_DEBIT.find(([re]) => re.test(what))?.[1] ??
      "earnings.other-pay";
  }
  const a = l.account.toLowerCase();
  if (a.startsWith("net pay held")) return "net.held";
  if (a.startsWith("net pay")) return "net.file";
  if (a.includes("loan")) return "deduction.loan";
  if (a.includes("fine")) return "deduction.fine";
  return "deduction.other";
}

/** The report's lines as posting groups, by department. */
export function groupsOf(lines: readonly PayLineIn[],
  heads: ReadonlyMap<string, number>): PostingGroup[] {
  const by = new Map<string, Partial<Record<PostingTerm, bigint>>>();
  const company: Partial<Record<PostingTerm, bigint>> = {};
  for (const l of lines) {
    const t = termOfLine(l);
    const into = l.side === "debit" ? by.get(l.department) ?? {} : company;
    into[t] = (into[t] ?? 0n) + l.amount;
    if (l.side === "debit") by.set(l.department, into);
  }
  const groups: PostingGroup[] = [...by].map(([department, terms]) =>
    ({ department, headcount: heads.get(department) ?? 1, terms }));
  const all = [...heads.values()].reduce((n, x) => n + x, 0);
  groups.push({ department: null, headcount: all, terms: company });
  return groups;
}

type Kind = "system" | "manual" | "reversal";
type Place = (date: string, kind: Kind,
  status: (p: string) => PeriodStatus) => { postingDate: string;
  originalPeriod: string | null } | null;

const place: Place = (date, kind, statusOf) => {
  try {
    return placePosting({ kind, date, statusOf, hasException: false,
      closePeriodHolder: false });
  } catch (e) {
    if (e instanceof EngineError) return null;
    throw e;
  }
};

/** The first request that listed a journal as already posted. */
function anchorOf(log: readonly LedgerEvent[], id: string): number | null {
  const ask = log.find((e): e is Extract<LedgerEvent,
    { kind: "period-ask" }> => e.kind === "period-ask" &&
    e.posted.includes(id));
  return ask === undefined ? null : ask.seq;
}

/** A system journal keeps the month it was posted in: its statuses are
 * those from before the first request that already counted it. */
function statusFor(log: readonly LedgerEvent[], id: string)
  : (p: string) => PeriodStatus {
  const at = anchorOf(log, id);
  return statusesOf(at === null ? log : log.filter((e) => e.seq < at));
}

const lineOf = (no: number, account: string, debit: bigint,
  credit: bigint, department: string | null, note = ""): JLine =>
  ({ no, account, debit: ledgerFils(debit), credit: ledgerFils(credit),
    department, note });

function seal(j: Omit<Journal, "total" | "number">, count: Map<string,
  number>): Journal | null {
  try {
    const total = checkBalanced(j.lines);
    const n = (count.get(j.series) ?? 0) + 1;
    count.set(j.series, n);
    return { ...j, total,
      number: `${j.series}-${String(n).padStart(4, "0")}` };
  } catch (e) {
    if (e instanceof EngineError) return null;
    throw e;
  }
}

const base = (id: string, series: string, origin: Origin,
  source: SourceKey): Omit<Journal, "lines" | "total" | "number" | "period"
  | "postingDate" | "originalPeriod" | "entryDate" | "rolledUp"> =>
  ({ id, series, origin, source, detail: "", memo: "", reason: null,
    preparedBy: null, signedBy: null, postedBy: null, reverses: null,
    reversedBy: null, ruleId: null, ruleVersion: null });

/** Everything the ledger holds, from the sources. */
export function buildLedger(src: Sources): Ledger {
  const journals: Journal[] = [];
  const exceptions: Exception[] = [];
  const count = new Map<string, number>();
  const standing: Standing[] = [];
  const add = (j: Journal | null, id: string, why: Why): Journal | null => {
    if (j === null) exceptions.push({ id, why, detail: id });
    else journals.push(j);
    return j;
  };
  const dated = (id: string, date: string, kind: Kind,
    status: (p: string) => PeriodStatus) => {
    const p = place(date, kind, status);
    if (p === null) exceptions.push({ id, why: "no-open-month",
      detail: id });
    return p;
  };

  // The demo opening: the sample company's history before the window,
  // oldest first (a stable sort: one day keeps the modules' order, so a
  // bill is booked before it is paid). History is posted at its own date
  // (closed months included: it was booked before they closed), so no
  // lock moves it.
  const opening = [...src.opening ?? []].sort((a, b) =>
    a.date.localeCompare(b.date));
  for (const o of opening) {
    add(seal({ ...base(o.id, SERIES.opening, "system", "opening"),
      detail: o.detail, entryDate: o.date, postingDate: o.date,
      period: periodOf(o.date), originalPeriod: null, postedBy: o.by,
      ruleId: o.ruleId, ruleVersion: 1, rolledUp: false,
      lines: o.lines.map((l, i) => lineOf(i + 1, l.account, l.debit,
        l.credit, null)) }, count), o.id, "unbalanced");
  }
  standing.push({ event: "opening", posted: journals.length,
    waiting: null });

  // The pay run, once the General manager has signed it off.
  const runId = `auto:pay-run:${src.run}`;
  let runJournal: Journal | null = null;
  let rolledUp = false;
  const sealed = src.log.find((e): e is Extract<LedgerEvent,
    { kind: "paid" }> => e.kind === "paid" && e.run === src.run)?.seal;
  const payLines = sealed ?? src.payLines;
  if (src.runSigned && payLines !== null) {
    const heads = src.headcounts;
    const small = [...heads.values()].some((n) => n < 3);
    const ev = evaluateRule(PAY_RULE, { event: "pay-run",
      groups: groupsOf(payLines, heads) });
    const p = dated(runId, src.today, "system", statusFor(src.log, runId));
    if (ev.ok && p !== null) {
      rolledUp = small;
      runJournal = add(seal({ ...base(runId, PAY_RULE.series, "system",
        "pay-run"), entryDate: src.today, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      memo: "", ruleId: PAY_RULE.id, ruleVersion: PAY_RULE.version,
      rolledUp, lines: ev.lines.map((l, i) => lineOf(i + 1,
        l.accountCode, l.debit, l.credit, l.departmentId)) }, count),
      runId, "unbalanced");
    } else if (!ev.ok) {
      exceptions.push({ id: runId, why: "unbalanced", detail: ev.code });
    }
  }
  standing.push({ event: "pay-run", posted: runJournal === null ? 0 : 1,
    waiting: runJournal !== null ? null : "run-unsigned" });

  // Settlements signed off: gratuity and leave pay, the engine's own.
  let settled = 0;
  for (const s of src.settlements.filter((x) => x.agreed)) {
    const id = `auto:settle:${s.employeeId}`;
    if (s.gratuity + s.leavePay !== s.total) continue;
    const ev = evaluateRule(SETTLE_RULE, { event: "final-settlement",
      groups: [{ department: null, headcount: 1, terms: {
        "settlement.gratuity": s.gratuity, "settlement.leave": s.leavePay,
        "settlement.net": s.total } }] });
    const p = dated(id, src.today, "system", statusFor(src.log, id));
    if (!ev.ok || p === null) continue;
    const j = add(seal({ ...base(id, SETTLE_RULE.series, "system",
      "final-settlement"), detail: s.name, entryDate: src.today,
    postingDate: p.postingDate, period: periodOf(p.postingDate),
    originalPeriod: p.originalPeriod, ruleId: SETTLE_RULE.id,
    ruleVersion: SETTLE_RULE.version, rolledUp: false,
    lines: ev.lines.map((l, i) => lineOf(i + 1, l.accountCode, l.debit,
      l.credit, l.departmentId)) }, count), id, "unbalanced");
    if (j !== null) settled += 1;
  }
  standing.push({ event: "final-settlement", posted: settled,
    waiting: settled > 0 ? null : "none-agreed" });

  // Expense claims signed off: the category map names the account, the
  // engine's rule posts net, the VAT shown (held) and the total owed.
  const open = (a: string): boolean => accountsFor(src.mode)
    .some((x) => x.code === a);
  const claimJournals = new Map<string, Journal>();
  // Numbered in the order the claims reached the ledger, so a posted
  // claim keeps its number when a later one is added (claims.ts).
  const end = Number.MAX_SAFE_INTEGER;
  for (const c of [...src.claims].sort((a, b) =>
    (a.bookedAt ?? end) - (b.bookedAt ?? end))) {
    const id = `auto:claim:${c.id}`;
    const post = expenseClaimPosting([{ category: c.category,
      net: c.gross - c.vat, vat: c.vat }], src.today,
    overridesFor(src.log, c.id), open);
    const ev = evaluateRule(EXPENSE_CLAIM_RULE, post.event);
    const p = dated(id, src.today, "system", statusFor(src.log, id));
    if (!ev.ok) {
      exceptions.push({ id, why: "unbalanced", detail: ev.code });
      continue;
    }
    if (p === null) continue;
    const j = add(seal({ ...base(id, EXPENSE_CLAIM_RULE.series, "system",
      "expense-claim"), detail: c.name, entryDate: src.today,
    postingDate: p.postingDate, period: periodOf(p.postingDate),
    originalPeriod: p.originalPeriod, ruleId: EXPENSE_CLAIM_RULE.id,
    ruleVersion: EXPENSE_CLAIM_RULE.version, rolledUp: false,
    flags: post.findings.map((f) => f.code),
    lines: ev.lines.map((l, i) => lineOf(i + 1, l.accountCode, l.debit,
      l.credit, l.departmentId)) }, count), id, "unbalanced");
    if (j !== null) claimJournals.set(c.id, j);
  }
  standing.push({ event: "expense-claim", posted: claimJournals.size,
    waiting: claimJournals.size > 0 ? null : "no-claims" });

  // The pay file, marked as paid (needs the run's own entry).
  const paid = src.log.find((e): e is Extract<LedgerEvent,
    { kind: "paid" }> => e.kind === "paid" && e.run === src.run);
  const fileId = `auto:file:${src.run}`;
  let fileJournal: Journal | null = null;
  const payable = runJournal === null ? LEDGER_ZERO : ledgerSum(
    runJournal.lines.filter((l) => l.account === "2110")
      .map((l) => l.credit));
  const held = src.rejected ?? 0n;
  const netFile = held > 0n && held < payable ? payable - held : payable;
  if (paid !== undefined && runJournal !== null && netFile > 0n) {
    const p = dated(fileId, paid.on, "system",
      statusesOf(src.log.filter((e) => e.seq < paid.seq)));
    if (p !== null) {
      fileJournal = add(seal({ ...base(fileId, SERIES.file, "system",
        "salary-file"), entryDate: paid.on, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      postedBy: paid.by, ruleId: "salary-file-release", ruleVersion: 1,
      rolledUp: false, lines: [lineOf(1, "2110", netFile, 0n, null),
        lineOf(2, "1090", 0n, netFile, null)] }, count), fileId,
      "unbalanced");
    }
  }
  // Claims signed off when the file was marked as paid are repaid with
  // it (Appendix B, "paid with the run, outside the file").
  const repaid = (paid?.claims ?? []).filter((c) =>
    claimJournals.has(c.id));
  const repaidTotal = repaid.reduce((n, c) => n +
    (src.claims.find((x) => x.id === c.id)?.gross ?? 0n), 0n);
  const repaidId = `auto:claims-paid:${src.run}`;
  let repaidJournal: Journal | null = null;
  if (paid !== undefined && repaidTotal > 0n) {
    const ev = evaluateRule(EXPENSE_PAID_RULE,
      expensePaidEvent(repaidTotal));
    const p = dated(repaidId, paid.on, "system",
      statusesOf(src.log.filter((e) => e.seq < paid.seq)));
    if (ev.ok && p !== null) {
      repaidJournal = add(seal({ ...base(repaidId, EXPENSE_PAID_RULE.series,
        "system", "expense-paid"), entryDate: paid.on,
      postingDate: p.postingDate, period: periodOf(p.postingDate),
      originalPeriod: p.originalPeriod, postedBy: paid.by,
      ruleId: EXPENSE_PAID_RULE.id, ruleVersion: EXPENSE_PAID_RULE.version,
      rolledUp: false, lines: ev.lines.map((l, i) => lineOf(i + 1,
        l.accountCode, l.debit, l.credit, l.departmentId)) }, count),
      repaidId, "unbalanced");
    }
  }
  standing.push({ event: "expense-paid", posted: repaidJournal === null
    ? 0 : 1, waiting: repaidJournal !== null ? null
      : paid === undefined ? "file-unpaid" : "no-claims" });
  standing.push({ event: "salary-file", posted: fileJournal === null
    ? 0 : 1, waiting: fileJournal !== null ? null
      : runJournal === null ? "no-run-entry" : "file-unpaid" });

  // The statement: the file's debit matched on the statement.
  const stmtId = `auto:stmt:${src.run}`;
  let stmt: Journal | null = null;
  let stmtWhy: WaitingWhy | null = "file-unpaid";
  if (fileJournal !== null) {
    const f = src.recon.file;
    stmtWhy = !src.recon.loaded || f === null ? "no-statement"
      : f.difference !== 0n || f.debit !== fileJournal.total
        ? "file-differs" : null;
  }
  if (fileJournal !== null && stmtWhy === null) {
    const p = dated(stmtId, src.today, "system",
      statusFor(src.log, stmtId));
    if (p !== null) {
      stmt = add(seal({ ...base(stmtId, SERIES.stmt, "system",
        "stmt-match"), entryDate: src.today, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      ruleId: "statement-match", ruleVersion: 1, rolledUp: false,
      lines: [lineOf(1, "1090", fileJournal.total, 0n, null),
        lineOf(2, cashAccount(src.mode), 0n, fileJournal.total, null)] },
      count), stmtId, "unbalanced");
    }
  }
  standing.push({ event: "stmt-match", posted: stmt === null ? 0 : 1,
    waiting: stmt !== null ? null : stmtWhy });
  standing.push({ event: "manual", posted: 0, waiting: null });

  // Other payments: not a payroll, each step its own journal (24bf).
  for (const o of src.others ?? []) {
    const p = dated(o.id, o.date, "system", statusFor(src.log, o.id));
    if (p === null) continue;
    add(seal({ ...base(o.id, SERIES.other, "system", "other-payment"),
      detail: o.detail, entryDate: o.date, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      postedBy: o.by, ruleId: "other-payment", ruleVersion: 1,
      rolledUp: false, lines: o.lines.map((l, i) => lineOf(i + 1,
        l.account, l.debit, l.credit, null)) }, count), o.id,
    "unbalanced");
  }

  // Supplier bills and payments: payables' own events, one journal each.
  for (const o of src.supplier ?? []) {
    const p = dated(o.id, o.date, "system", statusFor(src.log, o.id));
    if (p === null) continue;
    add(seal({ ...base(o.id, SERIES.supplier, "system", "supplier"),
      detail: o.detail, entryDate: o.date, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      postedBy: o.by, ruleId: "supplier-payables", ruleVersion: 1,
      rolledUp: false, lines: o.lines.map((l, i) => lineOf(i + 1,
        l.account, l.debit, l.credit, null)) }, count), o.id,
    "unbalanced");
  }

  // The gratuity accrual of the signed-off run, when posting is on.
  if (src.gratuity !== undefined) {
    let n = 0;
    for (const o of src.gratuity) {
      const p = dated(o.id, o.date, "system", statusFor(src.log, o.id));
      if (p === null) continue;
      const j = add(seal({ ...base(o.id, SERIES.gratuity, "system",
        "gratuity-accrual"), detail: o.detail, entryDate: o.date,
      postingDate: p.postingDate, period: periodOf(p.postingDate),
      originalPeriod: p.originalPeriod, postedBy: o.by,
      ruleId: "gratuity-accrual", ruleVersion: 1, rolledUp: o.lines
        .every((l) => l.department === null), lines: o.lines.map((l, i) =>
        lineOf(i + 1, l.account, l.debit, l.credit, l.department)) },
      count), o.id, "unbalanced");
      if (j !== null) n += 1;
    }
    standing.push({ event: "gratuity-accrual", posted: n,
      waiting: n > 0 ? null : "run-unsigned" });
  }
  // Sales, stock and fixed assets: each event is one journal, once.
  for (const o of src.books ?? []) {
    const p = o.history === true
      ? { postingDate: o.date, originalPeriod: null }
      : dated(o.id, o.date, "system", statusFor(src.log, o.id));
    if (p === null) continue;
    add(seal({ ...base(o.id, SERIES[o.source], "system", o.source),
      detail: o.detail, entryDate: o.date, postingDate: p.postingDate,
      period: periodOf(p.postingDate), originalPeriod: p.originalPeriod,
      postedBy: o.by, ruleId: o.ruleId, ruleVersion: 1,
      rolledUp: false, lines: o.lines.map((l, i) => lineOf(i + 1,
        l.account, l.debit, l.credit, null)) }, count), o.id,
    "unbalanced");
  }

  // What people did in the ledger itself, in the order they did it.
  for (const e of src.log) {
    const status = statusesOf(src.log.filter((x) => x.seq < e.seq));
    if (e.kind === "j-decide" && e.verdict === "sign") {
      const p = src.log.find((x): x is Extract<LedgerEvent,
        { kind: "j-prepare" }> => x.kind === "j-prepare" && x.seq === e.of);
      if (p === undefined) continue;
      const at = place(p.date, "manual", status);
      const id = `man:${p.seq}`;
      if (at === null) {
        exceptions.push({ id, why: "closed-month", detail: id });
        continue;
      }
      add(seal({ ...base(id, SERIES.manual, "manual", "manual"),
        detail: p.memo, entryDate: p.date, postingDate: at.postingDate,
        period: periodOf(at.postingDate), originalPeriod: null,
        memo: p.memo, reason: p.reason, preparedBy: p.by, signedBy: e.by,
        postedBy: e.by, rolledUp: false,
        lines: p.lines.map((l, i) => lineOf(i + 1, l.account, l.debit,
          l.credit, null, l.note)) }, count), id, "unbalanced");
    }
    if (e.kind === "reverse") {
      const of = journals.find((j) => j.id === e.of);
      // One reversal per journal, and a reversal is never reversed; the
      // demo opening is seeded history, never reversed by hand.
      if (of === undefined || of.origin === "reversal" ||
        of.source === "opening" ||
        journals.some((j) => j.reverses === of.id)) continue;
      const at = dated(`rev:${e.seq}`, of.postingDate, "reversal",
        status);
      if (at === null) continue;
      const swapped = swapSides(of.lines).map((l, i) => ({ ...l,
        no: i + 1 }));
      add(seal({ ...base(`rev:${e.seq}`, SERIES.reversal, "reversal",
        "reversal"), detail: of.number, entryDate: e.on,
      postingDate: at.postingDate, period: periodOf(at.postingDate),
      originalPeriod: at.originalPeriod ?? (periodOf(of.postingDate) !==
        periodOf(at.postingDate) ? periodOf(of.postingDate) : null),
      memo: of.memo, reason: e.reason, postedBy: e.by, reverses: of.id,
      rolledUp: of.rolledUp, lines: swapped }, count), `rev:${e.seq}`,
      "unbalanced");
    }
  }
  const done = journals.map((j) => {
    const r = journals.find((x) => x.reverses === j.id);
    return r === undefined ? j : { ...j, reversedBy: r.id };
  });
  return { journals: done, byId: new Map(done.map((j) => [j.id, j])),
    standing: standing.map((x) => x.event === "manual" ? { ...x, posted:
      done.filter((j) => j.origin === "manual").length } : x),
    exceptions };
}

/** The ids of the system journals posted so far (for a close request). */
export const postedSystemIds = (l: Ledger): string[] =>
  l.journals.filter((j) => j.origin === "system").map((j) => j.id);

/** Each account's sums over every posted line (nothing before). */
export function sumsOf(journals: readonly Journal[]): AccountSums[] {
  const by = new Map<string, AccountSums>();
  for (const j of journals) {
    for (const l of j.lines) {
      const s = by.get(l.account) ?? { code: l.account, openingDebit: 0n,
        openingCredit: 0n, debit: 0n, credit: 0n, maskedBefore: 0,
        maskedIn: 0 };
      s.debit += l.debit;
      s.credit += l.credit;
      by.set(l.account, s);
    }
  }
  return [...by.values()].sort((a, b) => a.code.localeCompare(b.code));
}

/** The trial balance: the engine's builder over the posted lines. */
export function trialOf(journals: readonly Journal[], mode: Mode,
  canSeePay: boolean): TrialBalance {
  return buildTrialBalance(factsOf(mode), sumsOf(journals), canSeePay);
}

export interface AccountLine {
  journal: Journal;
  line: JLine;
  /** Debit minus credit up to and including this line. */
  running: bigint;
}

/** One account's lines, oldest first, with the running balance. */
export function accountLines(journals: readonly Journal[], code: string)
  : AccountLine[] {
  const sorted = [...journals].sort((a, b) =>
    a.postingDate.localeCompare(b.postingDate));
  let running = 0n;
  const out: AccountLine[] = [];
  for (const j of sorted) {
    for (const l of j.lines.filter((x) => x.account === code)) {
      running += l.debit - l.credit;
      out.push({ journal: j, line: l, running });
    }
  }
  return out;
}

/** Why a month may not be closed yet, or null (a real month-end rule:
 * the month's own pay is posted first, and its pay file cleared). */
export function closeBlocker(l: Ledger, period: string,
  to: PeriodStatus, run: string): "run-unposted" | "file-uncleared" |
  null {
  if (period !== run || to === "open") return null;
  if (!l.journals.some((j) => j.id === `auto:pay-run:${run}`)) {
    return "run-unposted";
  }
  const cleared = l.journals.some((j) => j.id === `auto:file:${run}`);
  return to === "closed" && !cleared ? "file-uncleared" : null;
}

