import type {
  PayRunEntry,
  ReplayChange,
  ReplayNotReplayedCode,
} from "@payroll/contract";
import {
  calculatePayslip,
  calculateSettlement,
  DEFAULT_PAYROLL_PACKS,
  EngineError,
  fils,
  GRATUITY_PACKS,
  mulDiv,
  PAYROLL_PACKS,
  previewPayslipRuleChange,
  previewRuleChange,
  requireParam,
  selectPack,
  type Fils,
  type Payslip,
  type PayslipInput,
  type SettlementInput,
} from "@payroll/engine";
import { periodBounds } from "../leave/days";
import type { RunSnapshot, SnapshotEmployee } from "../payroll/compute";
import { inPeriod } from "../payroll/compute";
import { toPayslipInput } from "./to-engine";

/**
 * Pure replay of a stored run with one change (Plan 11 Task 4,
 * Rulings 1 to 3). Before and after are the same engine computation
 * with and without the change; the delta is never taken against what
 * was paid. Nothing here is stored.
 */
export interface Pair { gross: Fils; net: Fils }

export interface ComputedSettlementDelta {
  status: "none" | "not-affected" | "replayed" | "refused";
  before: Fils | null;
  after: Fils | null;
}

export interface ReplayComputedRow {
  employeeId: string;
  employeeName: string;
  status: "replayed" | "not-replayed";
  code: ReplayNotReplayedCode | null;
  engineCode: string | null;
  paidGross: Fils;
  before: Pair | null;
  after: Pair | null;
  baselineMatchesPaid: boolean | null;
  changedLines: { traceId: string; before: Fils; after: Fils }[];
  settlement: ComputedSettlementDelta;
}

export interface ReplayComputed {
  rows: ReplayComputedRow[];
  totals: { before: Fils; after: Fils; replayedCount: number;
    notReplayedCount: number };
}

/** Normal hours read from the payroll pack (no number in the API). */
export function contractHours(onDate: string): number {
  const pack = selectPack(PAYROLL_PACKS, onDate);
  return Number(requireParam(pack, "maxNormalHoursPerDay").value);
}

const NO_SETTLEMENT: ComputedSettlementDelta = { status: "none",
  before: null, after: null };

/** Product rounding of a raise (not law): HALF_UP once per amount. */
const raised = (a: Fils, bps: number): Fils =>
  mulDiv(a, BigInt(10000 + bps), 10000n, "HALF_UP");

function raiseInput(i: PayslipInput, bps: number): PayslipInput {
  const e = i.employee;
  return { ...i, employee: { ...e, basicMonthly: raised(e.basicMonthly, bps),
    allowances: e.allowances.map((a) => ({ ...a,
      monthly: raised(a.monthly, bps) })) } };
}

function isLeaver(e: SnapshotEmployee, s: RunSnapshot): boolean {
  const { first, last } = periodBounds(s.period);
  return e.lastWorkingDate !== null && e.lastWorkingDate >= first &&
    e.lastWorkingDate <= last;
}

/** The settlement input Plan 3's computePayRun builds for a leaver. */
function settlementInput(e: SnapshotEmployee, x: PayRunEntry | undefined,
  basic: Fils): SettlementInput {
  return { gratuity: { joiningDate: e.joiningDate,
    lastWorkingDate: e.lastWorkingDate!,
    unpaidLeaveDays: x?.serviceUnpaidLeaveDays ?? 0,
    lastBasicMonthly: basic, workerClass: e.workerClass },
  unusedLeaveDays: x?.unusedLeaveDays ?? 0 };
}

const recurringBasic = (e: SnapshotEmployee) => fils(e.components
  .filter((c) => c.code === "basic").reduce((n, c) => n + c.amount, 0n));

function guarded(f: () => { before: Fils; after: Fils })
  : ComputedSettlementDelta {
  try {
    return { status: "replayed", ...f() };
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    return { status: "refused", before: null, after: null };
  }
}

function settlementOf(e: SnapshotEmployee, x: PayRunEntry | undefined,
  s: RunSnapshot, change: ReplayChange, chosen: boolean)
  : ComputedSettlementDelta {
  if (!isLeaver(e, s)) return NO_SETTLEMENT;
  if (change.kind === "rule" && change.packId === "ae-payroll") {
    return { status: "not-affected", before: null, after: null };
  }
  const basic = recurringBasic(e);
  if (change.kind === "rule") {
    return guarded(() => {
      const p = previewRuleChange(settlementInput(e, x, basic),
        GRATUITY_PACKS, { packId: change.packId, key: change.key,
          newValue: change.newValue });
      return { before: p.before.value.total, after: p.after.value.total };
    });
  }
  const total = (b: Fils) => calculateSettlement(settlementInput(e, x, b),
    GRATUITY_PACKS).value.total;
  return guarded(() => ({ before: total(basic),
    after: chosen ? total(raised(basic, change.bps)) : total(basic) }));
}

/** Both payslips for one input under the change. */
function payslips(input: PayslipInput, change: ReplayChange,
  chosen: boolean): { before: Payslip; after: Payslip } {
  if (change.kind === "rule" && change.packId === "ae-payroll") {
    const p = previewPayslipRuleChange(input, DEFAULT_PAYROLL_PACKS,
      { packId: change.packId, key: change.key, newValue: change.newValue });
    return { before: p.before.value, after: p.after.value };
  }
  const before = calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value;
  if (change.kind === "rule" || !chosen) return { before, after: before };
  const after = calculatePayslip(raiseInput(input, change.bps),
    DEFAULT_PAYROLL_PACKS).value;
  return { before, after };
}

function changedLines(b: Payslip, a: Payslip) {
  const after = new Map(a.earnings.map((l) => [l.traceId, l.amount]));
  return b.earnings.filter((l) => after.get(l.traceId) !== l.amount)
    .map((l) => ({ traceId: l.traceId, before: l.amount,
      after: after.get(l.traceId) ?? fils(0n) }));
}

function chosenBy(change: ReplayChange, id: string): boolean {
  return change.kind !== "raise" || change.employeeIds === undefined ||
    change.employeeIds.includes(id);
}

function notReplayed(base: Pick<ReplayComputedRow, "employeeId" |
  "employeeName" | "paidGross">, code: ReplayNotReplayedCode,
engineCode: string | null): ReplayComputedRow {
  return { ...base, status: "not-replayed", code, engineCode,
    before: null, after: null, baselineMatchesPaid: null,
    changedLines: [], settlement: NO_SETTLEMENT };
}

function replayOne(e: SnapshotEmployee, s: RunSnapshot, paidGross: Fils,
  change: ReplayChange, hours: number): ReplayComputedRow {
  const base = { employeeId: e.employeeId, employeeName: e.name,
    paidGross };
  const x = s.entries.find((y) => y.employeeId === e.employeeId);
  const conv = toPayslipInput(e, x, s.period, hours);
  if (!conv.ok) return notReplayed(base, conv.code, null);
  const chosen = chosenBy(change, e.employeeId);
  try {
    const p = payslips(conv.input, change, chosen);
    const pair = (q: Payslip): Pair => ({ gross: fils(q.gross + conv.extras),
      net: fils(q.net + conv.extras) });
    const before = pair(p.before);
    return { ...base, status: "replayed", code: null, engineCode: null,
      before, after: pair(p.after),
      baselineMatchesPaid: before.gross === paidGross,
      changedLines: changedLines(p.before, p.after),
      settlement: settlementOf(e, x, s, change, chosen) };
  } catch (err) {
    if (!(err instanceof EngineError)) throw err;
    return notReplayed(base, "ENGINE_REFUSED", err.code);
  }
}

/** Every in-period employee of the snapshot, replayed or not. */
export function replayRun(s: RunSnapshot,
  paid: { employeeId: string; gross: Fils }[], change: ReplayChange)
  : ReplayComputed {
  const hours = contractHours(periodBounds(s.period).last);
  const paidBy = new Map(paid.map((p) => [p.employeeId, p.gross]));
  const rows = s.employees.filter((e) => inPeriod(e, s.period)).map((e) =>
    replayOne(e, s, paidBy.get(e.employeeId) ?? fils(0n), change, hours));
  const done = rows.filter((r) => r.status === "replayed");
  const sum = (f: (r: ReplayComputedRow) => Fils) =>
    fils(done.reduce((n, r) => n + f(r), 0n));
  return { rows, totals: { before: sum((r) => r.before!.gross),
    after: sum((r) => r.after!.gross), replayedCount: done.length,
    notReplayedCount: rows.length - done.length } };
}
