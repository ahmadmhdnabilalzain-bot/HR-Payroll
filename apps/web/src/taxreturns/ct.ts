import {
  computeCorporateTax,
  fils,
  type CtResult,
  type TraceLine,
  type VatPeriod,
} from "@payroll/engine";
import { ACCOUNTS, type LedgerAccount } from "../ledger/accounts";
import type { Journal } from "../ledger/derive";
import { isRegisterJournal } from "../ledger/register";
import {
  ctPeriodOf,
  keyOf,
  NO_SBR,
  type CtAdj,
  type Sbr,
  type TaxState,
} from "./model";

/**
 * The corporate tax workings, worked out from the ledger alone: the
 * accounting profit so far in the open tax period is the income the
 * books hold less the expenses (the register's fee income is in the
 * ledger too, so it is counted once), the adjustments a person added,
 * the small business relief answers, then the engine's
 * computeCorporateTax. The year is open, so every figure is "to date";
 * nothing is estimated for the months to come.
 */
export interface AcctSum {
  code: string;
  account: LedgerAccount | undefined;
  /** Income: credit less debit. Expense: debit less credit. */
  amount: bigint;
  journals: number;
}

export interface CtView {
  key: string;
  period: VatPeriod;
  asOf: string;
  /** The register's fee income in the ledger (its own line, in 4010). */
  sales: bigint;
  income: AcctSum[];
  expenses: AcctSum[];
  incomeTotal: bigint;
  expenseTotal: bigint;
  profit: bigint;
  revenue: bigint;
  adjs: CtAdj[];
  sbr: Sbr;
  payRunPosted: boolean;
  result: CtResult;
  trace: TraceLine[];
}

const TYPE = new Map(ACCOUNTS.map((a) => [a.code, a]));

/** Income and expense accounts posted from `from` to `to`. */
export function sumsOf(journals: readonly Journal[], from: string,
  to: string): { income: AcctSum[]; expenses: AcctSum[] } {
  const by = new Map<string, { d: bigint; c: bigint; j: Set<string> }>();
  for (const j of journals) {
    if (j.postingDate < from || j.postingDate > to) continue;
    for (const l of j.lines) {
      const s = by.get(l.account) ?? { d: 0n, c: 0n, j: new Set() };
      s.d += l.debit;
      s.c += l.credit;
      s.j.add(j.id);
      by.set(l.account, s);
    }
  }
  const pick = (type: "income" | "expense"): AcctSum[] => [...by]
    .filter(([code]) => TYPE.get(code)?.type === type)
    .map(([code, s]) => ({ code, account: TYPE.get(code),
      amount: type === "income" ? s.c - s.d : s.d - s.c,
      journals: s.j.size }))
    .filter((x) => x.amount !== 0n)
    .sort((a, b) => a.code.localeCompare(b.code));
  return { income: pick("income"), expenses: pick("expense") };
}

const total = (xs: readonly AcctSum[]): bigint =>
  xs.reduce((n, x) => n + x.amount, 0n);

/** The income the ledger holds in [from, to]: every income account, the
 * register's own journals included, once. */
export function ledgerIncomeIn(journals: readonly Journal[], from: string,
  to: string): bigint {
  return total(sumsOf(journals, from, to).income);
}

export const adjsOf = (t: TaxState, key: string): CtAdj[] =>
  t.adjs[key] ?? [];

export const sbrOf = (t: TaxState, key: string): Sbr =>
  t.sbr[key] ?? NO_SBR;

function compute(period: VatPeriod, profit: bigint, revenue: bigint,
  adjs: readonly CtAdj[], sbr: Sbr) {
  return computeCorporateTax({ periodStart: period.start,
    periodEnd: period.end, accountingProfit: fils(profit),
    adjustments: adjs.map((a) => ({ label: a.label,
      amount: fils(BigInt(a.amount)), effect: a.effect })),
    revenue: fils(revenue < 0n ? 0n : revenue),
    sbr: { elected: sbr.elected,
      revenueWithinThresholdInPriorPeriods: sbr.priorWithin,
      qualifyingFreeZoneOrMneMember: sbr.freeZoneOrMne } });
}

/** The corporate tax workings for the period that holds `asOf`. */
export function ctView(journals: readonly Journal[], t: TaxState,
  asOf: string): CtView {
  const period = ctPeriodOf(asOf);
  const key = keyOf("ct", period.start);
  const register = journals.filter((j) => isRegisterJournal(j.id));
  const sales = ledgerIncomeIn(register, period.start, asOf);
  const books = journals.filter((j) => !isRegisterJournal(j.id));
  const { income, expenses } = sumsOf(books, period.start, asOf);
  const incomeTotal = sales + total(income);
  const expenseTotal = total(expenses);
  const profit = incomeTotal - expenseTotal;
  const revenue = incomeTotal;
  const adjs = adjsOf(t, key);
  const sbr = sbrOf(t, key);
  const r = compute(period, profit, revenue, adjs, sbr);
  return { key, period, asOf, sales, income, expenses, incomeTotal,
    expenseTotal, profit, revenue, adjs, sbr,
    payRunPosted: journals.some((j) => j.source === "pay-run"),
    result: r.value, trace: r.trace };
}

/**
 * Whether the return can be sent for review: the relief must not be
 * "not assessed" (a missing answer or the relief's unsourced last
 * period). The relief's revenue test reads the ledger's income for the
 * period (`revenue`, from ledgerIncomeIn), the same figure the page
 * shows, so the reducer and the screen agree.
 */
export function ctReadyFor(t: TaxState, asOf: string,
  revenue: bigint): boolean {
  const period = ctPeriodOf(asOf);
  const key = keyOf("ct", period.start);
  const r = compute(period, 0n, revenue, adjsOf(t, key), sbrOf(t, key));
  return r.value.taxAfterRelief !== null;
}

export const ctReady = (v: CtView): boolean =>
  v.result.taxAfterRelief !== null;

export const traceOf = (v: CtView, id: string): TraceLine | undefined =>
  v.trace.find((x) => x.id === id);
