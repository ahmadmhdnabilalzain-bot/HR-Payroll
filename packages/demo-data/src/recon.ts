import { fils, formatAed, type Fils } from "@payroll/engine";
import { displayDate } from "./display";
import { pastMonthSlips } from "./pay";
import type { DemoCompany, DemoEmployee, SalaryRoute } from "./types";
import {
  activeWorkforce,
  codeInitials,
  SalaryFile,
  salaryFile,
} from "./workforce";

/**
 * Bank reconciliation data (FICTIONAL, deterministic): what the
 * payroll says should have been paid (derived from the payslips, the
 * salary file, the approved expense claims and the leaver's
 * settlement) and a demo bank statement for the October run and the
 * closed September run. Nothing here changes a pay run figure; the
 * statement is built from the company as given, so it always ties to
 * its salary file. No live bank feed: the statement files are demo
 * files picked by name.
 */

export type ReconPeriod = "2026-09" | "2026-10";
export const RECON_PERIODS: readonly ReconPeriod[] = ["2026-09", "2026-10"];
export const PERIOD_LABEL: Record<ReconPeriod, string> = {
  "2026-09": "September 2026", "2026-10": "October 2026" };

export type ExpectedKind = "salary" | "expense" | "settlement" |
  "salary-file";

/** One payment the payroll says should have happened. */
export interface ExpectedItem {
  id: string;
  kind: ExpectedKind;
  employeeId: string | null;
  name: string;
  /** Full IBAN (display it masked only); null for the file control. */
  iban: string | null;
  /** The reference the payment carries (person id, claim, file). */
  ourRef: string;
  amount: Fils;
  /** ISO date the payment was due. */
  due: string;
  /** Where the payroll says so, in a few words. */
  source: string;
}

/** One line of the bank statement, as the bank reports it. */
export interface StatementLine {
  id: string;
  date: string;
  valueDate: string;
  /** The bank's own reference. */
  reference: string;
  narrative: string;
  direction: "debit" | "credit";
  amount: Fils;
  /** Balance after this line (a memo line leaves it as it was). */
  balance: Fils;
  /** A credit confirmation: reported, but moves no balance here. */
  memo: boolean;
  iban: string | null;
  /** The payment reference the bank read from the file, if any. */
  ourRef: string | null;
  /** The bank reference of the credit this line gives back. */
  returnOf: string | null;
}

/** A credit the bank says is still on its way. */
export interface PendingNote {
  ourRef: string;
  valueDate: string;
  text: string;
}

export interface BankStatement {
  period: ReconPeriod;
  fileName: string;
  /** Demo size and the number of lines the import finds. */
  sizeKb: number;
  account: string;
  from: string;
  to: string;
  opening: Fils;
  closing: Fils;
  lines: StatementLine[];
  pending: PendingNote[];
}

export const aedText = (f: bigint): string => formatAed(fils(f));

export const maskIban = (iban: string): string =>
  `AE** **** **** **** ***${iban.slice(-4)}`;

const pad = (n: number, w: number): string => String(n).padStart(w, "0");

/** The employee's account, or null (held pay has none on file). */
const ibanOf = (e: DemoEmployee): string | null => e.iban?.value ?? null;

/** Who gets which exception in the October statement. */
export const OCT_CASES = {
  fee: "emp-006", returned: "emp-019", duplicate: "emp-010",
  late: "emp-021" } as const;

/** The reference of the salary file's control line, by route. */
const FILE_REF: Record<SalaryRoute, Record<ReconPeriod, string>> = {
  wps: { "2026-09": "SIF-SEP26", "2026-10": "SIF-OCT26" },
  plain: { "2026-09": "SAL-SEP26", "2026-10": "SAL-OCT26" },
};

/**
 * The words on the statement, by route. Only the words
 * change with the route: the lines, the amounts and the dates do not.
 */
const STATEMENT_WORDS: Record<SalaryRoute, { fileTag: string;
  creditTag: string; credit: string; fee: string }> = {
  wps: { fileTag: "SIF", creditTag: "WPS", credit: "WPS CREDIT",
    fee: "WPS FILE PROCESSING FEE" },
  plain: { fileTag: "SFL", creditTag: "SCR", credit: "SALARY CREDIT",
    fee: "SALARY FILE PROCESSING FEE" },
};

const personRef = (e: DemoEmployee): string => `PID${e.labourPersonId}`;

/** What the payroll says should have been paid in a month. */
export function expectedItems(c: DemoCompany, period: ReconPeriod)
  : ExpectedItem[] {
  const byId = new Map(c.employees.map((e) => [e.id, e]));
  const nameOf = (id: string): string => byId.get(id)?.fullName ?? id;
  const sal = (id: string, net: bigint, due: string,
    source: string): ExpectedItem | null => {
    const e = byId.get(id);
    const iban = e === undefined ? null : ibanOf(e);
    if (e === undefined || iban === null) return null;
    return { id: `exp:sal:${id}`, kind: "salary", employeeId: id,
      name: nameOf(id), iban, ourRef: personRef(e), amount: fils(net),
      due, source };
  };
  const slips = period === "2026-10"
    ? c.payRun.payslips.filter((s) => s.sif.included)
      .map((s) => ({ id: s.employeeId, net: s.payslip.net }))
    : pastMonthSlips(c, 9).map((s) => ({ id: s.employeeId,
      net: s.payslip.net }));
  const due = period === "2026-10" ? "2026-10-30" : "2026-09-29";
  const salary = slips.flatMap((s) => {
    const x = sal(s.id, s.net, due, "Payslip, net pay");
    return x === null ? [] : [x];
  });
  const total = salary.reduce((n, x) => n + x.amount, 0n);
  const control: ExpectedItem = { id: "exp:file", kind: "salary-file",
    employeeId: null, name: `${SalaryFile()}`, iban: null,
    ourRef: FILE_REF[c.salaryRoute][period], amount: fils(total),
    due: "2026-10-29",
    source: `${SalaryFile()} total` };
  if (period === "2026-09") {
    return [{ ...control, due: "2026-09-28" }, ...salary];
  }
  const claims = c.expenses.filter((x) => x.status === "approved")
    .flatMap((x) => {
      const e = byId.get(x.employeeId);
      const iban = e === undefined ? null : ibanOf(e);
      return iban === null ? [] : [{ id: `exp:exp:${x.id}`,
        kind: "expense" as const, employeeId: x.employeeId,
        name: nameOf(x.employeeId), iban, ourRef: x.id,
        amount: x.amount, due: "2026-10-30",
        source: "Expense claim, signed off" }];
    });
  const settle = c.payRun.settlements.map((s) => {
    const e = byId.get(s.employeeId)!;
    return { id: `exp:set:${s.employeeId}`, kind: "settlement" as const,
      employeeId: s.employeeId, name: e.fullName, iban: ibanOf(e),
      ourRef: `STL-${e.id}`, amount: s.result.total,
      due: "2026-10-29", source: "Final settlement" };
  });
  return [control, ...salary, ...claims, ...settle];
}

/** The statement is built from the company before any IBAN is typed. */
type Draft = Omit<StatementLine, "id" | "balance">;

function line(d: Partial<Draft> & Pick<Draft, "date" | "reference" |
  "direction" | "amount" | "narrative">): Draft {
  return { valueDate: d.date, memo: false, iban: null, ourRef: null,
    returnOf: null, ...d };
}

const refOf = (date: string, tag: string, n: number): string =>
  `${codeInitials()}${date.slice(2, 4)}${date.slice(5, 7)}` +
  `${date.slice(8, 10)}${tag}${pad(n, 4)}`;

/** The statements, as the bank sends them. */
export function buildStatement(c: DemoCompany, period: ReconPeriod)
  : BankStatement {
  const items = expectedItems(c, period);
  const control = items.find((x) => x.kind === "salary-file")!;
  const salary = items.filter((x) => x.kind === "salary");
  const oct = period === "2026-10";
  const sent = oct ? "2026-10-29" : "2026-09-28";
  const paid = oct ? "2026-10-30" : "2026-09-29";
  const last = oct ? "2026-10-31" : "2026-09-30";
  const drafts: Draft[] = [];
  const words = STATEMENT_WORDS[c.salaryRoute];
  const iban = (x: ExpectedItem): string => x.iban ?? "";
  drafts.push(line({ date: sent, valueDate: paid,
    reference: refOf(sent, words.fileTag, 1), direction: "debit",
    amount: control.amount, ourRef: control.ourRef,
    narrative: `SALARY FILE ${control.ourRef} ${pad(salary.length, 2)} ` +
      "CREDITS" }));
  let n = 0;
  const confirm = (x: ExpectedItem, amount: Fils, extra = ""): Draft => {
    n += 1;
    return line({ date: paid, reference: refOf(paid, words.creditTag, n),
      direction: "credit", amount, memo: true, iban: iban(x),
      ourRef: x.ourRef, narrative: `${words.credit} ` +
        `${x.name.toUpperCase()} ${x.ourRef}${extra}` });
  };
  for (const x of salary) {
    if (oct && x.employeeId === OCT_CASES.late) continue;
    const short = oct && x.employeeId === OCT_CASES.fee;
    drafts.push(confirm(x, short ? fils(x.amount - 500n) : x.amount,
      short ? " LESS TRANSFER CHARGE" : ""));
    if (oct && x.employeeId === OCT_CASES.duplicate) {
      drafts.push({ ...drafts[drafts.length - 1]! });
    }
    if (oct && x.employeeId === OCT_CASES.returned) {
      const first = drafts[drafts.length - 1]!;
      drafts.push(line({ date: last, reference: refOf(last, "RTN", 1),
        direction: "credit", amount: x.amount, iban: iban(x),
        ourRef: x.ourRef, returnOf: first.reference,
        narrative: `RETURNED CREDIT ACCOUNT CLOSED ${x.ourRef}` }));
    }
  }
  const pending: PendingNote[] = [];
  const bankLine = (date: string, tag: string, k: number, amount: bigint,
    narrative: string): Draft => line({ date, reference: refOf(date, tag, k),
    direction: "debit", amount: fils(amount), narrative });
  if (oct) {
    const late = salary.find((x) => x.employeeId === OCT_CASES.late);
    if (late !== undefined) {
      pending.push({ ourRef: late.ourRef, valueDate: "2026-11-02",
        text: "Credit held by the receiving bank, value date " +
          displayDate("2026-11-02") });
    }
    for (const x of items.filter((i) => i.kind === "expense" ||
      i.kind === "settlement")) {
      const settle = x.kind === "settlement";
      drafts.push(line({ date: settle ? sent : paid,
        reference: refOf(paid, settle ? "STL" : "EXP", 1),
        direction: "debit", amount: x.amount, ourRef: x.ourRef,
        iban: settle ? null : x.iban,
        narrative: `${settle ? "FINAL SETTLEMENT" : "EXPENSE REIMBURSEMENT"}` +
          ` ${x.name.toUpperCase()} ${x.ourRef}` }));
    }
    drafts.push(bankLine(last, "PRO", 1, 185000n,
      "PAYMENT PRO SERVICES LLC VISA PROCESSING"));
    drafts.push(bankLine(last, "FEE", 1, 7500n, "ACCOUNT MAINTENANCE FEE"));
    drafts.push(bankLine(last, "FEE", 2, 1500n, words.fee));
  } else {
    drafts.push(bankLine(last, "FEE", 1, 7500n, "ACCOUNT MAINTENANCE FEE"));
  }
  drafts.sort((a, b) => a.date.localeCompare(b.date));
  const opening = oct ? 475000000n : 482500000n;
  let bal = opening;
  const lines = drafts.map((d, i): StatementLine => {
    if (!d.memo) bal += d.direction === "debit" ? -d.amount : d.amount;
    return { ...d, id: `${period}:L${pad(i + 1, 3)}`, balance: fils(bal) };
  });
  const count = lines.length;
  return { period, fileName: oct ? `${codeInitials()}-PAYROLL-2026-10.csv`
    : `${codeInitials()}-PAYROLL-2026-09.csv`,
  sizeKb: 8 + Math.round(count / 4),
  account: `Payroll account, ${activeWorkforce().identity.name}`,
  from: oct ? "2026-10-01" : "2026-09-01", to: last,
  opening: fils(opening), closing: fils(bal), lines, pending };
}

/** The demo statement files the import step offers, by name. */
export interface StatementFile {
  name: string;
  period: ReconPeriod;
  sizeKb: number;
  lines: number;
}

export function statementFiles(c: DemoCompany): StatementFile[] {
  return RECON_PERIODS.map((p) => {
    const s = buildStatement(c, p);
    return { name: s.fileName, period: p, sizeKb: s.sizeKb,
      lines: s.lines.length };
  });
}

/** Demo statement lines are never read as someone's pay. */
export const RECON_NOTE = (): string => "Demo statement: no live bank " +
  "feed. The lines were made for this walk-through and tie to the " +
  `${salaryFile()}.`;
