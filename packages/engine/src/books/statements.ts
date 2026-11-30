import { CASH_ACCOUNT_CODES } from "../ledger/report-cash";
import {
  buildBalanceSheet,
  buildProfitAndLoss,
  type StatementSection,
} from "../ledger/report-statements";
import { buildTrialBalance, type TrialBalance }
  from "../ledger/report-trial";
import type { AccountFact, AccountSums } from "../ledger/report-types";

/**
 * Ledger statements (LEDGER 24dm, FIN-006): the income statement, the
 * balance sheet and the cash flow of one month, each with a comparative
 * column, an account statement and a supplier statement. Pure: money is
 * bigint fils, no clock, no screen. "Prepared from the ledger": nothing
 * here claims an audit, a filing or an acceptance.
 *
 * Rules, fixed here so every screen says the same thing:
 * - COMPARATIVE RULE: the comparative column is the month before the
 *   one asked for ("prior month"). For the balance sheet it is the
 *   position at the end of that month. January compares with December.
 * - A statement of a month counts only journals posted on or before the
 *   month's last day, by posting date. A journal posted later (a later
 *   month) never moves it, so a closed month's statement stays as it
 *   was.
 * - CASH FLOW METHOD: indirect. The result of the month, plus the
 *   month's movement in every other balance-sheet account (a rise in an
 *   asset is cash out, a rise in a liability or equity is cash in). It
 *   is then checked against the cash accounts themselves.
 * - Nothing in this ledger books a closing entry, so the balance sheet
 *   carries "result to date" (income less expense since the ledger
 *   began) as its own line, and the equation holds with it.
 */
export interface StatementsLine {
  account: string;
  debit: bigint;
  credit: bigint;
}

/** The part of a posted journal a statement reads. */
export interface StatementsJournal {
  id: string;
  number: string;
  /** ISO posting date: the month a statement counts it in. */
  date: string;
  memo: string;
  lines: readonly StatementsLine[];
}

export type StatementsKind = "trial" | "income" | "balance" | "cash";

/** One line of a statement, on the account's natural side. */
export interface StatementsRow {
  code: string | null;
  name: string;
  nameAr: string;
  amount: bigint;
  /** The comparative month's figure; null when none was asked for. */
  prior: bigint | null;
}

export interface StatementsSection {
  key: string;
  rows: StatementsRow[];
  total: bigint;
  priorTotal: bigint | null;
}

export interface StatementsChecks {
  /** Debits equal credits over every posted line to the month. */
  trialBalanced: boolean;
  /** Assets equal liabilities, equity and the result to date. */
  balanceTies: boolean;
  /** Cash flow's closing cash equals the cash accounts' balance. */
  cashTies: boolean;
  ok: boolean;
}

export interface StatementsIncome {
  period: string;
  prior: string | null;
  income: StatementsSection;
  expenses: StatementsSection;
  result: bigint;
  priorResult: bigint | null;
}

export interface StatementsBalance {
  period: string;
  prior: string | null;
  assets: StatementsSection;
  liabilities: StatementsSection;
  equity: StatementsSection;
  resultToDate: bigint;
  priorResultToDate: bigint | null;
  liabilitiesAndEquity: bigint;
  priorLiabilitiesAndEquity: bigint | null;
}

export interface StatementsCash {
  period: string;
  prior: string | null;
  /** The month's result, the first step of the indirect method. */
  result: bigint;
  priorResult: bigint | null;
  /** Movements in the other balance-sheet accounts, as cash effect. */
  assets: StatementsSection;
  liabilities: StatementsSection;
  equity: StatementsSection;
  net: bigint;
  priorNet: bigint | null;
  opening: bigint;
  priorOpening: bigint | null;
  closing: bigint;
  priorClosing: bigint | null;
  /** The cash accounts' balance to the month's end, worked out apart. */
  accountsBalance: bigint;
  /** The cash accounts that stood in the ledger. */
  accounts: StatementsRow[];
}

// ---- periods -----------------------------------------------------------

export const statementsPeriodOf = (date: string): string =>
  date.slice(0, 7);

/** The month before a "YYYY-MM" (January: the December before). */
export function statementsPriorPeriod(period: string): string {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  const [py, pm] = m === 1 ? [y - 1, 12] : [y, m - 1];
  return `${String(py).padStart(4, "0")}-${String(pm).padStart(2, "0")}`;
}

function nextPeriod(period: string): string {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}`;
}

/**
 * The months a picker offers: from the first posting to the later of
 * the last posting and `today`'s month, oldest first. No postings: none.
 */
export function statementsPeriods(journals: readonly StatementsJournal[],
  today: string): string[] {
  if (journals.length === 0) return [];
  const all = journals.map((j) => statementsPeriodOf(j.date)).sort();
  const first = all[0]!;
  const last = [all[all.length - 1]!, statementsPeriodOf(today)].sort()[1]!;
  const out: string[] = [];
  for (let p = first; p <= last && out.length < 600; p = nextPeriod(p)) {
    out.push(p);
  }
  return out;
}

// ---- sums --------------------------------------------------------------

/**
 * Each account's sums for a month. `month`: the opening is everything
 * before the month, the window is the month. `to-date`: no opening, the
 * window is everything up to the month's end. Later postings are left
 * out in both.
 */
export function statementsSums(journals: readonly StatementsJournal[],
  period: string, basis: "month" | "to-date"): AccountSums[] {
  const by = new Map<string, AccountSums>();
  for (const j of journals) {
    const p = statementsPeriodOf(j.date);
    if (p > period) continue;
    const before = basis === "month" && p < period;
    for (const l of j.lines) {
      const s = by.get(l.account) ?? { code: l.account, openingDebit: 0n,
        openingCredit: 0n, debit: 0n, credit: 0n, maskedBefore: 0,
        maskedIn: 0 };
      if (before) {
        s.openingDebit += l.debit;
        s.openingCredit += l.credit;
      } else {
        s.debit += l.debit;
        s.credit += l.credit;
      }
      by.set(l.account, s);
    }
  }
  return [...by.values()].sort((a, b) => a.code.localeCompare(b.code));
}

/** The trial balance to the end of a month (the engine's builder). */
export function statementsTrial(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string): TrialBalance {
  return buildTrialBalance(facts, statementsSums(journals, period,
    "to-date"), true);
}

// ---- helpers -----------------------------------------------------------

const zero = (v: bigint | null): bigint => v ?? 0n;

function sectionOf(key: string, rows: StatementsRow[],
  comparative: boolean): StatementsSection {
  const kept = rows.filter((r) => r.amount !== 0n ||
    zero(r.prior) !== 0n);
  return { key, rows: kept,
    total: kept.reduce((a, r) => a + r.amount, 0n),
    priorTotal: comparative
      ? kept.reduce((a, r) => a + zero(r.prior), 0n) : null };
}

/** Rows of this month and of the comparative month, joined by code. */
function joined(now: readonly StatementsRow[],
  prior: readonly StatementsRow[] | null): StatementsRow[] {
  if (prior === null) return now.map((r) => ({ ...r, prior: null }));
  const by = new Map(prior.map((r) => [r.code, r]));
  const seen = new Set<string | null>();
  const out: StatementsRow[] = now.map((r) => {
    seen.add(r.code);
    return { ...r, prior: by.get(r.code)?.amount ?? 0n };
  });
  for (const r of prior) {
    if (!seen.has(r.code)) out.push({ ...r, amount: 0n, prior: r.amount });
  }
  return out.sort((a, b) => (a.code ?? "").localeCompare(b.code ?? ""));
}

const rowsOfSection = (s: StatementSection): StatementsRow[] =>
  s.rows.map((r) => ({ code: r.accountCode, name: r.name,
    nameAr: r.nameAr, amount: r.amount ?? 0n, prior: null }));

// ---- income statement --------------------------------------------------

function incomeParts(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string) {
  const p = buildProfitAndLoss(facts, statementsSums(journals, period,
    "month"), true);
  return { income: rowsOfSection(p.income), expenses:
    rowsOfSection(p.expenses) };
}

/** Income and expenses of a month, with the prior month beside it. */
export function statementsIncome(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string, comparative: boolean)
  : StatementsIncome {
  const prior = comparative ? statementsPriorPeriod(period) : null;
  const now = incomeParts(journals, facts, period);
  const was = prior === null ? null : incomeParts(journals, facts, prior);
  const income = sectionOf("income", joined(now.income,
    was?.income ?? null), comparative);
  const expenses = sectionOf("expenses", joined(now.expenses,
    was?.expenses ?? null), comparative);
  return { period, prior, income, expenses,
    result: income.total - expenses.total,
    priorResult: comparative
      ? zero(income.priorTotal) - zero(expenses.priorTotal) : null };
}

// ---- balance sheet -----------------------------------------------------

function balanceParts(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string) {
  const b = buildBalanceSheet(facts, statementsSums(journals, period,
    "to-date"), true);
  return { assets: rowsOfSection(b.assets),
    liabilities: rowsOfSection(b.liabilities),
    equity: rowsOfSection(b.equity), result: zero(b.resultToDate) };
}

/** The position at a month's end, with the prior month's beside it. */
export function statementsBalance(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string, comparative: boolean)
  : StatementsBalance {
  const prior = comparative ? statementsPriorPeriod(period) : null;
  const now = balanceParts(journals, facts, period);
  const was = prior === null ? null : balanceParts(journals, facts, prior);
  const assets = sectionOf("assets", joined(now.assets,
    was?.assets ?? null), comparative);
  const liabilities = sectionOf("liabilities", joined(now.liabilities,
    was?.liabilities ?? null), comparative);
  const equity = sectionOf("equity", joined(now.equity,
    was?.equity ?? null), comparative);
  const priorResult = was === null ? null : was.result;
  return { period, prior, assets, liabilities, equity,
    resultToDate: now.result, priorResultToDate: priorResult,
    liabilitiesAndEquity: liabilities.total + equity.total + now.result,
    priorLiabilitiesAndEquity: priorResult === null ? null
      : zero(liabilities.priorTotal) + zero(equity.priorTotal) +
        priorResult };
}

// ---- cash flow ---------------------------------------------------------

/** The cash accounts that stand on this chart. */
export const statementsCashCodes = (facts: readonly AccountFact[],
  codes: readonly string[] = CASH_ACCOUNT_CODES): string[] =>
  codes.filter((c) => facts.some((f) => f.code === c));

function cashParts(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string,
  cash: ReadonlySet<string>) {
  const month = statementsSums(journals, period, "month");
  const byType = new Map(facts.map((f) => [f.code, f]));
  const effect = (type: AccountFact["type"]): StatementsRow[] => {
    const rows: StatementsRow[] = [];
    for (const s of month) {
      const f = byType.get(s.code);
      if (f === undefined || f.type !== type || cash.has(s.code)) continue;
      const net = s.debit - s.credit;
      // Debit minus credit, turned: a rise in an asset (a debit) is cash
      // out; a rise in a liability or equity (a credit) is cash in.
      rows.push({ code: f.code, name: f.name, nameAr: f.nameAr,
        amount: -net, prior: null });
    }
    return rows;
  };
  const pl = incomeParts(journals, facts, period);
  const sum = (r: StatementsRow[]) => r.reduce((a, x) => a + x.amount, 0n);
  const result = sum(pl.income) - sum(pl.expenses);
  const bal = (s: AccountSums) => s.openingDebit - s.openingCredit +
    s.debit - s.credit;
  const opening = month.filter((s) => cash.has(s.code))
    .reduce((a, s) => a + s.openingDebit - s.openingCredit, 0n);
  const accountsBalance = month.filter((s) => cash.has(s.code))
    .reduce((a, s) => a + bal(s), 0n);
  const accounts: StatementsRow[] = month.filter((s) => cash.has(s.code))
    .map((s) => {
      const f = byType.get(s.code)!;
      return { code: s.code, name: f.name, nameAr: f.nameAr,
        amount: bal(s), prior: null };
    });
  return { result, assets: effect("asset"),
    liabilities: effect("liability"), equity: effect("equity"),
    opening, accountsBalance, accounts };
}

/**
 * Cash flow of a month, indirect, with the prior month beside it. A
 * liability or equity account's rise is cash in and an asset's rise is
 * cash out: every row is the account's credit minus debit.
 */
export function statementsCash(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string, comparative: boolean,
  codes: readonly string[] = CASH_ACCOUNT_CODES): StatementsCash {
  const cash = new Set(statementsCashCodes(facts, codes));
  const prior = comparative ? statementsPriorPeriod(period) : null;
  const now = cashParts(journals, facts, period, cash);
  const was = prior === null ? null
    : cashParts(journals, facts, prior, cash);
  const assets = sectionOf("assets", joined(now.assets,
    was?.assets ?? null), comparative);
  const liabilities = sectionOf("liabilities", joined(now.liabilities,
    was?.liabilities ?? null), comparative);
  const equity = sectionOf("equity", joined(now.equity,
    was?.equity ?? null), comparative);
  const net = now.result + assets.total + liabilities.total + equity.total;
  const priorNet = was === null ? null : was.result +
    zero(assets.priorTotal) + zero(liabilities.priorTotal) +
    zero(equity.priorTotal);
  return { period, prior, result: now.result,
    priorResult: was === null ? null : was.result,
    assets, liabilities, equity, net, priorNet,
    opening: now.opening,
    priorOpening: was === null ? null : was.opening,
    closing: now.opening + net,
    priorClosing: was === null || priorNet === null ? null
      : was.opening + priorNet,
    accountsBalance: now.accountsBalance,
    accounts: joined(now.accounts, was?.accounts ?? null) };
}

// ---- the checks --------------------------------------------------------

/** The three ties of a month: trial, balance sheet, cash flow. */
export function statementsChecks(journals: readonly StatementsJournal[],
  facts: readonly AccountFact[], period: string,
  codes: readonly string[] = CASH_ACCOUNT_CODES): StatementsChecks {
  const t = statementsTrial(journals, facts, period);
  const trialBalanced = t.balanced && t.totals.debit === t.totals.credit;
  const b = statementsBalance(journals, facts, period, false);
  const balanceTies = b.assets.total === b.liabilitiesAndEquity;
  const c = statementsCash(journals, facts, period, false, codes);
  const cashTies = c.closing === c.accountsBalance;
  return { trialBalanced, balanceTies, cashTies,
    ok: trialBalanced && balanceTies && cashTies };
}

/**
 * The journals behind an account's figure in a month (their numbers,
 * oldest first), for an explain drawer. `month`: the month's own; the
 * balance sheet's figures use `to-date`.
 */
export function statementsJournalNumbers(
  journals: readonly StatementsJournal[], code: string, period: string,
  basis: "month" | "to-date"): string[] {
  return journals.filter((j) => {
    const p = statementsPeriodOf(j.date);
    return (basis === "month" ? p === period : p <= period) &&
      j.lines.some((l) => l.account === code);
  }).sort((a, b) => a.date.localeCompare(b.date) ||
    a.number.localeCompare(b.number)).map((j) => j.number);
}

// ---- account statement -------------------------------------------------

export interface StatementsAccountLine {
  date: string;
  journalId: string;
  number: string;
  memo: string;
  debit: bigint;
  credit: bigint;
  /** Debit minus credit up to and including this line. */
  running: bigint;
}

export interface StatementsAccount {
  code: string;
  period: string;
  /** Debit minus credit before the month. */
  opening: bigint;
  lines: StatementsAccountLine[];
  debit: bigint;
  credit: bigint;
  closing: bigint;
}

/** One account in one month: opening, lines with running balance, closing. */
export function statementsAccount(journals: readonly StatementsJournal[],
  code: string, period: string): StatementsAccount {
  const sorted = [...journals].sort((a, b) =>
    a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  let opening = 0n;
  let running = 0n;
  let debit = 0n;
  let credit = 0n;
  const lines: StatementsAccountLine[] = [];
  for (const j of sorted) {
    const p = statementsPeriodOf(j.date);
    if (p > period) continue;
    for (const l of j.lines) {
      if (l.account !== code) continue;
      if (p < period) {
        opening += l.debit - l.credit;
        running = opening;
        continue;
      }
      running += l.debit - l.credit;
      debit += l.debit;
      credit += l.credit;
      lines.push({ date: j.date, journalId: j.id, number: j.number,
        memo: j.memo, debit: l.debit, credit: l.credit, running });
    }
  }
  return { code, period, opening, lines, debit, credit,
    closing: opening + debit - credit };
}

// ---- supplier statement ------------------------------------------------

export type StatementsSupplierKind = "bill" | "credit-note" | "payment";

/** A document of a supplier: a bill, a credit note or a payment. */
export interface StatementsSupplierDoc {
  id: string;
  date: string;
  kind: StatementsSupplierKind;
  ref: string;
  /** Positive fils. */
  amount: bigint;
}

export interface StatementsSupplierLine extends StatementsSupplierDoc {
  /** Added to what is owed (a bill). */
  charge: bigint;
  /** Taken off what is owed (a credit note or a payment). */
  relief: bigint;
  /** What the company owes the supplier after this line. */
  running: bigint;
}

export interface StatementsSupplier {
  period: string;
  opening: bigint;
  lines: StatementsSupplierLine[];
  billed: bigint;
  settled: bigint;
  closing: bigint;
}

const KIND_ORDER: Record<StatementsSupplierKind, number> =
  { bill: 0, "credit-note": 1, payment: 2 };

/**
 * A supplier's month: what was owed before, then bills (up), credit
 * notes and payments (down), each with the balance owed after it, and
 * what is owed at the end. Later documents are left out.
 */
export function statementsSupplier(
  docs: readonly StatementsSupplierDoc[], period: string)
  : StatementsSupplier {
  const sorted = [...docs].sort((a, b) => a.date.localeCompare(b.date) ||
    KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id.localeCompare(b.id));
  const signed = (d: StatementsSupplierDoc): bigint =>
    d.kind === "bill" ? d.amount : -d.amount;
  let opening = 0n;
  let running = 0n;
  let billed = 0n;
  let settled = 0n;
  const lines: StatementsSupplierLine[] = [];
  for (const d of sorted) {
    const p = statementsPeriodOf(d.date);
    if (p > period) continue;
    if (p < period) {
      opening += signed(d);
      running = opening;
      continue;
    }
    running += signed(d);
    const charge = d.kind === "bill" ? d.amount : 0n;
    const relief = d.kind === "bill" ? 0n : d.amount;
    billed += charge;
    settled += relief;
    lines.push({ ...d, charge, relief, running });
  }
  return { period, opening, lines, billed, settled,
    closing: opening + billed - settled };
}
