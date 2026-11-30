import {
  MONEY_MAX_FILS,
  REIMBURSEMENT_WPS_NOTE,
  type PayRunEntry,
  type PayRunProblem,
  type Period,
  type SifBucket,
  type TraceLine,
} from "@payroll/contract";
import {
  calculateRunPayslip,
  EngineError,
  fils,
  parseAed,
  type DeductionLineKind,
  type DeferredDeduction,
  type Fils,
  type LeaveShare,
  type PayslipFlag,
} from "@payroll/engine";
import { applyReimbursements } from "../expenses/reimburse";
import { periodBounds } from "../leave/days";
import { settle, type ComputedSettlement } from "./compute-settlement";
import {
  basicOf,
  earningLines,
  engineInputOf,
  inputsOf,
  needsHours,
  needsProbation,
} from "./run-input";
import type {
  RunSnapshot,
  SnapshotEmployee,
  SnapshotInputs,
} from "./run-types";

export type {
  RunSnapshot,
  SnapshotComponent,
  SnapshotEmployee,
  SnapshotReimbursement,
} from "./run-types";

/**
 * Pure pay-run arithmetic: stored inputs in, lines and trace out. No
 * database, clock, environment or randomness: the same snapshot gives
 * the same payslips. Each person's month is the engine's
 * (`calculateRunPayslip`); one-offs the run entry carries are added
 * after it, outside proration and the deduction caps. Nothing is
 * assumed: an input that is missing is a named problem.
 */
export interface ComputedLine {
  code: string;
  label: string;
  amount: Fils;
  sifBucket: SifBucket;
  kind: "recurring" | "override" | "one-off";
  traceId: string;
}

export interface ComputedDeduction {
  ref: string;
  kind: DeductionLineKind;
  label: string;
  amount: Fils;
  traceId: string;
}

/** Why a payslip is computed but not in the payment file. */
export type HeldReason = "no-payment-account";

export interface ComputedPayslip {
  employeeId: string;
  employeeName: string;
  period: Period;
  lines: ComputedLine[];
  gross: Fils;
  net: Fils;
  notComputed: string[];
  settlement: ComputedSettlement | null;
  trace: TraceLine[];
  /** Plan 6: never in lines or gross; net = salaryNet + total. */
  reimbursements: ComputedReimbursement[];
  reimbursementTotal: Fils;
  salaryNet: Fils;
  reimbursementNote: typeof REIMBURSEMENT_WPS_NOTE | null;
  /** What came off pay (caps applied); empty on an older payslip. */
  deductions: ComputedDeduction[];
  totalDeductions: Fils;
  /** Unpaid days the engine counted (the payment file reports them). */
  unpaidDays: number;
  /** Deferred by the caps: asked for again next month. */
  deferred: DeferredDeduction[];
  flags: PayslipFlag[];
  held: HeldReason | null;
}

export interface ComputedReimbursement {
  claimId: string;
  label: string;
  amount: Fils;
  traceId: string;
}

type Problem = PayRunProblem;
const problem = (employeeId: string, code: Problem["code"],
  missing: string[]): Problem => ({ employeeId, code, missing });

export function inPeriod(e: SnapshotEmployee, p: Period): boolean {
  const { first, last } = periodBounds(p);
  return e.joiningDate <= last &&
    (e.lastWorkingDate === null || e.lastWorkingDate >= first);
}

function isLeaver(e: SnapshotEmployee, p: Period): boolean {
  const { first, last } = periodBounds(p);
  return e.lastWorkingDate !== null && e.lastWorkingDate >= first &&
    e.lastWorkingDate <= last;
}

/** Codes that appear more than once (a second amount is never picked). */
const repeated = (cs: string[]) =>
  cs.filter((c, i) => cs.indexOf(c) !== i);

/**
 * Typed monthly amounts replace the computation, so they are refused;
 * one-off codes that clash with a component and codes given twice are
 * VALIDATION_FAILED; inputs that need a person are named (time inputs,
 * pay terms); a leaver needs unusedLeaveDays and a service unpaid
 * count (entered, or counted from records, never assumed).
 */
function entryProblems(e: SnapshotEmployee, x: PayRunEntry, p: Period,
  cap: bigint | null): Problem[] {
  const codes = e.components.map((c) => c.code);
  const inp = inputsOf(e);
  const oneOffCodes = (x.oneOffs ?? []).map((o) => o.code);
  const bad = [
    ...((x.componentOverrides ?? []).length > 0
      ? ["componentOverrides"] : []),
    ...(basicOf(e) === undefined ? ["basic"] : []),
    ...oneOffCodes.filter((c) => codes.includes(c) ||
      ENGINE_CODES.includes(c)),
    ...repeated(oneOffCodes),
    ...(cap !== null && (x.oneOffs ?? []).some((o) =>
      parseAed(o.amount) > cap) ? ["oneOffs.cap"] : []),
    ...inp.missing,
    ...(needsHours(inp) && inp.terms === null
      ? ["payTerms.normalHoursPerDay"] : []),
    ...(needsProbation(inp) && inp.terms === null
      ? ["payTerms.probationEndDate"] : [])];
  const out: Problem[] = [];
  if (bad.length > 0) {
    out.push(problem(e.employeeId, "VALIDATION_FAILED",
      [...new Set(bad)]));
  }
  const clash = isLeaver(e, p) ? entryOverRecords(x, inp) : [];
  if (clash.length > 0) {
    out.push(problem(e.employeeId, "VALIDATION_FAILED", clash));
  }
  const settlementMissing = [
    ...(x.unusedLeaveDays === undefined && !hasUnusedLeave(inp)
      ? ["unusedLeaveDays"] : []),
    ...(x.serviceUnpaidLeaveDays === undefined &&
      inp.serviceUnpaidLeaveDays === null
      ? ["serviceUnpaidLeaveDays"] : [])];
  if (isLeaver(e, p) && settlementMissing.length > 0) {
    out.push(problem(e.employeeId, "SETTLEMENT_INPUT_REQUIRED",
      settlementMissing));
  }
  return out;
}

/** Line codes the engine uses; a one-off may not take one. */
const ENGINE_CODES = ["overtime", "night-overtime", "rest-day-work",
  "holiday-work", "leave-encashment"];

/**
 * Stored records win for a leaver's settlement (24bj 3: no manual
 * edits): an entered value that differs from what the records give is a
 * named problem. An entry is used only where the records give nothing.
 */
export function entryOverRecords(x: PayRunEntry, i: SnapshotInputs)
  : string[] {
  const out: string[] = [];
  if (x.serviceUnpaidLeaveDays !== undefined &&
    i.serviceUnpaidLeaveDays !== null &&
    x.serviceUnpaidLeaveDays !== i.serviceUnpaidLeaveDays) {
    out.push("serviceUnpaidLeaveDays:differsFromRecords");
  }
  const u = i.unusedLeave;
  if (x.unusedLeaveDays !== undefined && u !== undefined && u !== null &&
    BigInt(x.unusedLeaveDays) * BigInt(u.den) !== BigInt(u.num)) {
    out.push("unusedLeaveDays:differsFromRecords");
  }
  return out;
}

const hasUnusedLeave = (i: SnapshotInputs): boolean =>
  i.unusedLeave !== undefined && i.unusedLeave !== null;

/** The stored share of a day as the engine's exact share, or null. */
function shareOf(i: SnapshotInputs): LeaveShare | null {
  return hasUnusedLeave(i) ? { num: BigInt(i.unusedLeave!.num),
    den: BigInt(i.unusedLeave!.den) } : null;
}

/** How a derived share was reached, shown before the leave pay line. */
export function accruedTrace(i: SnapshotInputs): TraceLine {
  const u = i.unusedLeave!;
  return { id: "leave.accrued", label: "Unused annual leave at exit",
    formula: "annualDays x (fullMonths + workedInLastMonth / " +
      "daysInLastMonth) / 12 - takenDays, kept as an exact share of a day",
    inputs: { annualDays: String(u.annualDays),
      fullMonths: String(u.fullMonths),
      workedInLastMonth: String(u.workedInLastMonth),
      daysInLastMonth: String(u.daysInLastMonth),
      takenDays: String(u.takenDays),
      basis: u.firstYear === true
        ? "Decree-Law 33 of 2021 Article 29(1)(b): two days for each " +
          "month of service of more than six months and less than a " +
          "year; the month of leaving by days worked is our reading"
        : "Decree-Law 33 of 2021 Article 29(1)(c) gives leave for " +
          "parts of the last year and names no method; this is our " +
          "reading, from the stored annual leave" },
    result: `${u.num}/${u.den} days`, rules: [] };
}

function lineTrace(l: ComputedLine): TraceLine {
  return { id: l.traceId, label: l.label,
    formula: "entered one-off amount", inputs: { entry: "pay run input" },
    result: String(l.amount), rules: [] };
}

const kindOf = (id: string): DeductionLineKind =>
  id.slice("ded.".length).split("#")[0] as DeductionLineKind;

function mapEngine(e: SnapshotEmployee, x: PayRunEntry, p: Period,
  s: RunSnapshot) {
  const r = calculateRunPayslip(engineInputOf(e, p, s.wpsRoute, s.policy));
  const v = r.value;
  const recurring = earningLines(e, v).map((l): ComputedLine =>
    ({ ...l, kind: "recurring" }));
  const oneOffs = (x.oneOffs ?? []).map((o): ComputedLine => ({
    code: o.code, label: o.label, amount: parseAed(o.amount),
    sifBucket: o.sifBucket, kind: "one-off", traceId: `pay.${o.code}` }));
  const extra = fils(oneOffs.reduce((n, l) => n + l.amount, 0n));
  const lines = [...recurring, ...oneOffs];
  const trace = [...r.trace, ...oneOffs.map(lineTrace),
    ...(oneOffs.length > 0 ? [{ id: "pay.net-with-one-offs",
      label: "Net pay", formula: "salary net + one-off earnings",
      inputs: { net: String(v.net), oneOffs: String(extra) },
      result: String(fils(v.net + extra)), rules: [] }] : [])];
  const deductions = v.deductions.map((d): ComputedDeduction => ({
    ref: d.traceId === "ded.gpssa" ? "gpssa"
      : d.traceId.split("#")[1] ?? d.traceId, kind: kindOf(d.traceId),
    label: d.label, amount: d.amount, traceId: d.traceId }));
  return { lines, trace, deductions, v, extra };
}

function payslipOf(e: SnapshotEmployee, x: PayRunEntry, p: Period,
  s: RunSnapshot): ComputedPayslip {
  const m = mapEngine(e, x, p, s);
  const gross = fils(m.v.gross + m.extra);
  const net = fils(m.v.net + m.extra);
  const inp = inputsOf(e);
  const settlement = isLeaver(e, p) ? settle({
    joiningDate: e.joiningDate, lastWorkingDate: e.lastWorkingDate!,
    workerClass: e.workerClass }, basicOf(e)!.amount,
  inp.serviceUnpaidLeaveDays ?? x.serviceUnpaidLeaveDays!,
  shareOf(inp) ?? x.unusedLeaveDays!,
  hasUnusedLeave(inp) ? accruedTrace(inp) : undefined) : null;
  return { employeeId: e.employeeId, employeeName: e.name, period: p,
    lines: m.lines, gross, net, notComputed: [...m.v.notComputed],
    settlement, trace: m.trace, reimbursements: [],
    reimbursementTotal: fils(0n), salaryNet: net,
    reimbursementNote: null, deductions: m.deductions,
    totalDeductions: m.v.totalDeductions, unpaidDays: m.v.unpaidDays,
    deferred: m.v.deferred, flags: m.v.flags,
    held: e.bank === null ? "no-payment-account" : null };
}

function entryMap(s: RunSnapshot, problems: Problem[]) {
  const byId = new Map<string, PayRunEntry>();
  const known = new Set(s.employees.filter((e) => inPeriod(e, s.period))
    .map((e) => e.employeeId));
  for (const x of s.entries) {
    if (!known.has(x.employeeId)) {
      problems.push(problem(x.employeeId, "EMPLOYEE_NOT_IN_PERIOD", []));
    } else if (byId.has(x.employeeId)) {
      problems.push(problem(x.employeeId, "VALIDATION_FAILED",
        ["duplicate entry"]));
    } else byId.set(x.employeeId, x);
  }
  return byId;
}

/**
 * The engine refuses an input it cannot price (a bad code, a date
 * outside the month, consent missing): named by field, never by value.
 */
function refusal(e: SnapshotEmployee, err: unknown): Problem {
  if (!(err instanceof EngineError)) throw err;
  const field = err.detail.field ??
    (err.detail.workerClass === undefined ? undefined : "workerClass");
  return problem(e.employeeId, "VALIDATION_FAILED",
    [field === undefined ? err.code : `${err.code}: ${field}`]);
}

export interface ComputedRun {
  /** Run-level problems: nothing is made while any stands. */
  problems: Problem[];
  /** People who cannot be computed, each named with the missing input. */
  uncomputed: Problem[];
  payslips: ComputedPayslip[];
  gross: Fils;
}

/**
 * Run-level problems (an entry for someone outside the period, a
 * duplicate entry, a run gross the wire cannot carry) stop the run. A
 * person who cannot be computed is named with the reason and the others
 * are computed: the run is made, and it cannot be signed off while any
 * such person remains (LEDGER 24bo).
 */
export function computePayRun(s: RunSnapshot): ComputedRun {
  const problems: Problem[] = [];
  const uncomputed: Problem[] = [];
  const entries = entryMap(s, problems);
  const cap = s.policy?.oneOffCap == null ? null
    : parseAed(s.policy.oneOffCap);
  const paid = s.employees.filter((e) => inPeriod(e, s.period));
  const slips: ComputedPayslip[] = [];
  for (const e of paid) {
    const x = entries.get(e.employeeId) ?? { employeeId: e.employeeId };
    if (e.components.length === 0) {
      uncomputed.push(problem(e.employeeId, "SALARY_MISSING", ["salary"]));
      continue;
    }
    const own = entryProblems(e, x, s.period, cap);
    // A missing account holds the pay out of the file; a missing labour
    // id still stops this person (no file line can be made without one).
    if (e.labourPersonId === null) {
      own.push(problem(e.employeeId, "EMPLOYEE_BANK_MISSING",
        ["labourPersonId"]));
    }
    if (own.length > 0) {
      uncomputed.push(...own);
      continue;
    }
    try {
      slips.push(payslipOf(e, x, s.period, s));
    } catch (err) {
      uncomputed.push(refusal(e, err));
    }
  }
  const none = { problems, uncomputed, payslips: [] as ComputedPayslip[],
    gross: fils(0n) };
  if (problems.length > 0) return none;
  // Reimbursements are added last, after the salary net is known.
  const withClaims = slips.map((p) =>
    applyReimbursements(p, s.reimbursements));
  const over = capProblems(withClaims);
  const payslips = withClaims.filter((p) =>
    !over.some((o) => o.employeeId === p.employeeId));
  uncomputed.push(...over);
  const gross = fils(payslips.reduce((n, p) => n + p.gross, 0n));
  const last = payslips.at(-1);
  if (gross > MONEY_MAX_FILS && last !== undefined) {
    problems.push(problem(last.employeeId, "VALIDATION_FAILED",
      ["runGross"]));
    return none;
  }
  return { problems, uncomputed, payslips, gross };
}

/**
 * Amounts the wire format cannot carry (above 999,999,999.99 AED): a
 * payslip gross or net (with reimbursements), or a settlement total.
 */
function capProblems(ps: ComputedPayslip[]): Problem[] {
  const out: Problem[] = [];
  for (const p of ps) {
    const s = p.settlement;
    const over = [
      ...(p.gross > MONEY_MAX_FILS ? ["gross"] : []),
      ...(p.net > MONEY_MAX_FILS && p.gross <= MONEY_MAX_FILS
        ? ["net"] : []),
      ...(s?.status === "computed" && s.total > MONEY_MAX_FILS
        ? ["settlement"] : [])];
    if (over.length > 0) {
      out.push(problem(p.employeeId, "VALIDATION_FAILED", over));
    }
  }
  return out;
}
