import {
  fils,
  type StatementsBalance,
  type StatementsCash,
  type StatementsIncome,
  type StatementsRow,
  type StatementsSection,
} from "@payroll/engine";
import type { Explanation } from "../../components/explain/types";
import type { Cell } from "../../lib/csv";
import { accountExplain, partsOf, totalExplain, type Basis, type Ctx }
  from "./explain";

/**
 * A statement as lines: a label, this month's figure, the month
 * before's, and the working behind the figure. The page draws the lines
 * as a table; the PDF and the CSV are made from the same cells.
 */
export interface Line {
  label: string;
  /** The account behind the line, for its statement; else none. */
  code?: string;
  /** Null: a heading, no figure. */
  amount: bigint | null;
  prior: bigint | null;
  why?: Explanation;
}

export interface Built {
  lines: Line[];
  total: Line;
  /** The headline figure, with its working. */
  figure: Line;
}

const head = (label: string): Line =>
  ({ label, amount: null, prior: null });

const m = (v: bigint): Cell => ({ fils: fils(v) });

/** A line as the table's cells: label, amount, and the comparison. */
export function cellsOf(l: Line, comparative: boolean): Cell[] {
  const first: Cell[] = [l.label, l.amount === null ? "" : m(l.amount)];
  if (!comparative) return first;
  const prior = l.prior;
  return [...first, prior === null ? "" : m(prior),
    l.amount === null || prior === null ? ""
      : { fils: fils(l.amount - prior), signed: true }];
}

function rowLines(c: Ctx, rows: readonly StatementsRow[], basis: Basis)
  : Line[] {
  return rows.map((r): Line => ({
    label: r.code === null ? r.name : c.acct(r.code),
    amount: r.amount, prior: r.prior,
    ...(r.code === null ? {} : { code: r.code,
      why: accountExplain(c, r.code, basis, c.acct(r.code)) }) }));
}

/** A section: heading, its accounts, and its total with the working. */
function sectionLines(c: Ctx, s: StatementsSection, basis: Basis,
  title: string, totalLabel: string): Line[] {
  if (s.rows.length === 0) return [];
  return [head(title), ...rowLines(c, s.rows, basis),
    { label: totalLabel, amount: s.total, prior: s.priorTotal,
      why: totalExplain(c, `${basis}:${s.key}`, totalLabel,
        partsOf(c, s.rows)) }];
}

export function incomeBuilt(c: Ctx, s: StatementsIncome): Built {
  const say = c.say;
  const result: Line = { label: say("result"), amount: s.result,
    prior: s.priorResult,
    why: totalExplain(c, "income:result", say("result"), [
      { label: say("tot.income"), amount: s.income.total },
      { label: say("tot.expenses"), amount: s.expenses.total,
        less: true }]) };
  return { lines: [...sectionLines(c, s.income, "income",
    say("sec.income"), say("tot.income")),
  ...sectionLines(c, s.expenses, "income", say("sec.expenses"),
    say("tot.expenses"))], total: result, figure: result };
}

export function balanceBuilt(c: Ctx, s: StatementsBalance): Built {
  const say = c.say;
  const sec = (x: StatementsSection, title: string, total: string) =>
    sectionLines(c, x, "balance", title, total);
  const result: Line = { label: say("resultDate"), amount: s.resultToDate,
    prior: s.priorResultToDate,
    why: totalExplain(c, "balance:result", say("resultDate"),
      [{ label: say("sec.assets"), amount: s.assets.total },
        { label: say("tot.liabilities"), amount: s.liabilities.total,
          less: true },
        { label: say("tot.equity"), amount: s.equity.total,
          less: true }]) };
  const le: Line = { label: say("tot.le"),
    amount: s.liabilitiesAndEquity, prior: s.priorLiabilitiesAndEquity,
    why: totalExplain(c, "balance:le", say("tot.le"),
      [{ label: say("tot.liabilities"), amount: s.liabilities.total },
        { label: say("tot.equity"), amount: s.equity.total },
        { label: say("resultDate"), amount: s.resultToDate }]) };
  const assets: Line = { label: say("tot.assets"), amount: s.assets.total,
    prior: s.assets.priorTotal,
    why: totalExplain(c, "balance:assets", say("tot.assets"),
      partsOf(c, s.assets.rows)) };
  return { lines: [...sec(s.assets, say("sec.assets"), say("tot.assets")),
    ...sec(s.liabilities, say("sec.liabilities"), say("tot.liabilities")),
    ...sec(s.equity, say("sec.equity"), say("tot.equity")), result],
  total: le, figure: assets };
}

export function cashBuilt(c: Ctx, s: StatementsCash): Built {
  const say = c.say;
  const net: Line = { label: say("cash.net"), amount: s.net,
    prior: s.priorNet,
    why: totalExplain(c, "cash:net", say("cash.net"), [
      { label: say("cash.result"), amount: s.result },
      { label: say("cash.assets"), amount: s.assets.total },
      { label: say("cash.liabilities"), amount: s.liabilities.total },
      { label: say("cash.equity"), amount: s.equity.total }]) };
  const closing: Line = { label: say("cash.closing"), amount: s.closing,
    prior: s.priorClosing,
    why: totalExplain(c, "cash:closing", say("cash.closing"), [
      { label: say("cash.opening"), amount: s.opening },
      { label: say("cash.net"), amount: s.net }]) };
  const accountsTotal: Line = { label: say("cash.accounts"),
    amount: s.accountsBalance,
    prior: s.accounts.some((r) => r.prior !== null)
      ? s.accounts.reduce((a, r) => a + (r.prior ?? 0n), 0n) : null,
    why: totalExplain(c, "cash:accounts", say("cash.accounts"),
      partsOf(c, s.accounts)) };
  const part = (x: StatementsSection, key: "cash.assets" |
    "cash.liabilities" | "cash.equity"): Line[] => x.rows.length === 0
    ? [] : [...rowLines(c, x.rows, "cash"),
      { label: say(key), amount: x.total, prior: x.priorTotal }];
  return { lines: [
    { label: say("cash.result"), amount: s.result, prior: s.priorResult },
    ...part(s.assets, "cash.assets"),
    ...part(s.liabilities, "cash.liabilities"),
    ...part(s.equity, "cash.equity"), net,
    { label: say("cash.opening"), amount: s.opening,
      prior: s.priorOpening }, closing,
    head(say("cash.accounts")), ...s.accounts.map((r): Line => ({
      label: r.code === null ? r.name : c.acct(r.code),
      amount: r.amount, prior: r.prior }))],
  total: accountsTotal, figure: closing };
}
