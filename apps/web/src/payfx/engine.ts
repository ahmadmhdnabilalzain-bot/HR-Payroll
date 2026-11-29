import {
  bonusPlan,
  employedIn,
  netNoteOf,
  pastRuns,
  payrollJournal,
  payslipInput,
  payslipWithoutPension,
  totalsOf,
  trafficFines,
  type DemoCompany,
  type DemoEmployee,
  type PayrollJournal,
} from "@payroll/demo-data";
import { buildSif } from "@payroll/demo-data/sif";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  fils,
  type DeductionRequest,
  type Fils,
  type LoanInstalment,
  type Payslip,
  type PayslipInput,
} from "@payroll/engine";
import { withIbans } from "../demo/data/adapter";
import { detailOf } from "../demo/data/run-detail";
import type { RunDetail } from "../demo/data/run-types";
import { demoCompany } from "../tenant/company";
import type { FxContext, FxItem } from "./effects";
import { HOLD_WORDS } from "./hold";

/**
 * The engine part of the session pay effects (24ap), a lazy chunk.
 * Everything here goes through the same engine functions the package
 * uses for every payslip: `calculatePayslip` (or its steps without
 * pension for nationals), `buildSif` and `payrollJournal`. Nothing is
 * worked out by hand but additions of fils.
 */
export interface NextLine {
  itemId: string;
  kind: FxItem["kind"];
  label: string;
  /** Signed: a payment is positive, what is taken is negative. */
  amount: Fils;
  /** What the person asked to have taken; the cap may take less. */
  requested: Fils;
  deferred: Fils;
}

export interface NextPerson {
  employeeId: string;
  /** The payslip before any session effect. */
  baseGross: Fils;
  baseNet: Fils;
  gross: Fils;
  deductions: Fils;
  net: Fils;
  lines: NextLine[];
  /** False when the person is not paid in the next run (a leaver). */
  paid: boolean;
}

export interface NextRun {
  month: string;
  people: NextPerson[];
  baseNet: Fils;
  net: Fils;
  payments: Fils;
  taken: Fils;
}

export interface PayFx {
  ctx: FxContext;
  /** The company after the IBANs and the salary holds. */
  holdRun(ibans: Readonly<Record<string, string>>,
    holds: ReadonlyMap<string, string>): RunDetail;
  holdJournal(ibans: Readonly<Record<string, string>>,
    holds: ReadonlyMap<string, string>): PayrollJournal;
  nextRun(items: readonly FxItem[]): NextRun;
}

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

function slipOf(e: DemoEmployee, input: PayslipInput): Payslip {
  return e.workerClass === "uae-national"
    ? payslipWithoutPension(input).value
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value;
}

/** The company with the held people out of the file, as an IBAN fix
 * puts a person in (the file is rebuilt through packages/wps). */
export function holdCompany(c: DemoCompany,
  holds: ReadonlyMap<string, string>): DemoCompany {
  if (holds.size === 0) return c;
  const payslips = c.payRun.payslips.map((s) => {
    const why = holds.get(s.employeeId);
    return why === undefined || !s.sif.included ? s
      : { ...s, sif: { included: false as const,
        reason: `${HOLD_WORDS}: ${why}.` } };
  });
  const payRun = { ...c.payRun, payslips, totals: totalsOf(payslips) };
  const sif = buildSif(c.company, c.employees, payRun, c.salaryRoute);
  const approvals = c.approvals.map((a) => a.kind === "pay-run"
    ? { ...a, amount: payRun.totals.net, amountNote: netNoteOf(payRun) }
    : a);
  return { ...c, payRun, sif, approvals };
}

const HELD_TEXT = "Held out of the salary file until the bank details " +
  "are entered.";

/** The pay run's words, said right for a hold (not a missing IBAN). */
function patched(d: RunDetail, holds: ReadonlyMap<string, string>)
  : RunDetail {
  const explain = { ...d.explain };
  for (const [id, why] of holds) {
    const e = explain[`person:${id}`];
    if (e === undefined) continue;
    explain[`person:${id}`] = { ...e, steps: e.steps.map((x) =>
      x.text === HELD_TEXT ? { ...x, text: `Held out of the salary file: ` +
        `HR put the salary on hold (${why}).` } : x) };
  }
  const held = explain["run:held"];
  if (held !== undefined) {
    explain["run:held"] = { ...held, summary: "Net pay of the people " +
      "with no valid bank account yet and of anyone HR has put on hold. " +
      "It is held, never part-paid." };
  }
  return { ...d, explain };
}

function nextMonth(c: DemoCompany): { year: number; month: number } {
  const m = c.payRun.month + 1;
  return m > 12 ? { year: c.payRun.year + 1, month: 1 }
    : { year: c.payRun.year, month: m };
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

export function buildPayFx(): PayFx {
  const base = demoCompany();
  const sept = new Map((pastRuns(base).find((r) => r.month === 9)
    ?.payslips ?? []).map((s) => [s.employeeId, s]));
  const ctx: FxContext = {
    fines: trafficFines(base).map((f) => ({ id: f.id,
      employeeId: f.employeeId, amount: f.amount, offence: f.offence })),
    bonusRows: bonusPlan(base).rows.map((r) => ({
      employeeId: r.employeeId, net: r.net, bonus: r.bonus })) };
  const runs = new Map<string, RunDetail>();
  const journals = new Map<string, PayrollJournal>();
  const key = (ibans: Readonly<Record<string, string>>,
    holds: ReadonlyMap<string, string>): string =>
    JSON.stringify([Object.entries(ibans).sort(),
      [...holds].sort()]);
  return {
    ctx,
    holdRun: (ibans, holds) => {
      const k = key(ibans, holds);
      const hit = runs.get(k);
      if (hit !== undefined) return hit;
      const d = patched(detailOf(holdCompany(withIbans(base, ibans),
        holds), sept), holds);
      runs.set(k, d);
      return d;
    },
    holdJournal: (ibans, holds) => {
      const k = key(ibans, holds);
      const hit = journals.get(k);
      if (hit !== undefined) return hit;
      const j = payrollJournal(holdCompany(withIbans(base, ibans), holds));
      journals.set(k, j);
      return j;
    },
    nextRun: (items) => nextRunOf(base, items),
  };
}

/** The next month's payslip of each person the effects touch. */
export function nextRunOf(c: DemoCompany, items: readonly FxItem[])
  : NextRun {
  const when = nextMonth(c);
  const ids = [...new Set(items.map((i) => i.employeeId))];
  const people = ids.map((id): NextPerson => {
    const e = c.employees.find((x) => x.id === id)!;
    const mine = items.filter((i) => i.employeeId === id);
    const paid = employedIn(e, when.year, when.month);
    const input = payslipInput(e, when);
    const before = slipOf(e, input);
    const asked: DeductionRequest[] = mine.filter((i) =>
      i.kind === "fine").map((i) => ({ ref: i.id, kind: "violation",
      amount: i.amount, consentOnFile: true }));
    const loans: LoanInstalment[] = mine.filter((i) =>
      i.kind === "loan" || i.kind === "advance").map((i) => ({
      ref: `NEW-${i.id}`, instalment: i.amount,
      balance: i.principal ?? i.amount, consentOnFile: true }));
    const after = slipOf(e, { ...input,
      deductions: [...input.deductions, ...asked],
      loans: [...input.loans, ...loans] });
    const lines = mine.map((i): NextLine => {
      if (i.direction === "pay") {
        return { itemId: i.id, kind: i.kind, label: i.label,
          amount: i.amount, requested: i.amount, deferred: fils(0n) };
      }
      const ref = i.kind === "fine" ? i.id : `NEW-${i.id}`;
      const taken = sum(after.deductions.filter((l) =>
        l.traceId.endsWith(`#${ref}`)).map((l) => l.amount));
      const deferred = sum(after.deferred.filter((x) => x.ref === ref)
        .map((x) => x.deferred));
      return { itemId: i.id, kind: i.kind, label: i.label,
        amount: fils(-taken), requested: i.amount, deferred };
    });
    const paidIn = sum(lines.filter((l) => l.amount > 0n)
      .map((l) => l.amount));
    const wage = sum(mine.filter((i) => i.direction === "pay" && i.wage)
      .map((i) => i.amount));
    return { employeeId: id, baseGross: before.gross, baseNet: before.net,
      gross: fils(after.gross + wage), deductions: after.totalDeductions,
      net: fils(after.net + paidIn), lines, paid };
  });
  const paying = people.filter((p) => p.paid);
  return { month: `${MONTHS[when.month - 1]} ${when.year}`, people,
    baseNet: sum(paying.map((p) => p.baseNet)),
    net: sum(paying.map((p) => p.net)),
    payments: sum(paying.flatMap((p) => p.lines).filter((l) =>
      l.amount > 0n).map((l) => l.amount)),
    taken: sum(paying.flatMap((p) => p.lines).filter((l) =>
      l.amount < 0n).map((l) => -l.amount)) };
}

/** The next run's journal view: both sides, always equal. */
export function nextJournal(n: NextRun, items: readonly FxItem[]) {
  const paying = new Set(n.people.filter((p) => p.paid)
    .map((p) => p.employeeId));
  const pay = (k: FxItem["kind"]): Fils => sum(items.filter((i) =>
    i.kind === k && paying.has(i.employeeId)).map((i) => i.amount));
  const debits: { account: string; amount: Fils }[] = [
    { account: "Salary cost: Expense repayments", amount: pay("claim") },
    { account: "Salary cost: Pay corrections", amount: pay("correction") },
    { account: "Salary cost: Bonus", amount: pay("bonus") },
    { account: "Net pay not paid out, taken from pay", amount: n.taken },
  ].filter((l) => l.amount !== 0n);
  const credits: { account: string; amount: Fils }[] = [
    { account: "Net pay to the salary file", amount: n.payments },
    { account: "Taken from pay: loans, advances and fines",
      amount: n.taken },
  ].filter((l) => l.amount !== 0n);
  const dr = sum(debits.map((l) => l.amount));
  const cr = sum(credits.map((l) => l.amount));
  return { month: n.month, debits, credits, total: dr,
    balanced: dr === cr };
}
