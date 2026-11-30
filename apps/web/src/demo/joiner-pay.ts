import {
  accruedHalves,
  balanceHalves,
  baseId,
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  explainTrace,
  fils,
  MONEY_IDS,
  type Payslip,
  type PayslipInput,
  type TraceLine,
} from "@payroll/engine";
import type { Explanation, ExplainRule, SourceStatus }
  from "../components/explain/types";
import type { AnnualBalance, PayslipView } from "./data/people-types";
import type { NewHire } from "./more-state";

/**
 * A joiner's payslip and leave balance (LEDGER 24ao residual). They
 * exist only once a hire is signed off (the overlay calls these for a
 * joiner and nothing else), so the default story, the pay run and the
 * headline figures never see them. The payslip is the engine's own
 * first-month slip for the hire's basic pay, part month from the first
 * day, with no allowances (the form asks for none). It is not in the
 * pay run: the run's 31 people and its totals stay as they are.
 */
export const joinerSlipId = (hireId: string): string =>
  `joiner-slip-${hireId}`;

export const hireOfSlip = (slipId: string): string =>
  slipId.replace(/^joiner-slip-/, "");

function inputOf(h: NewHire, probationEnds: string): PayslipInput {
  const year = Number(h.startOn.slice(0, 4));
  const month = Number(h.startOn.slice(5, 7));
  return { year, month,
    employee: { workerClass: h.nationality === "AE" ? "uae-national"
      : "expat-full-time", joiningDate: h.startOn, leavingDate: null,
    probationEndDate: probationEnds, shiftWorker: false,
    normalHoursPerDay: 8, basicMonthly: fils(h.basic), allowances: [],
    gpssa: null },
    absences: [], sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0,
    overtime: [], restDayWork: [], encashLeaveDays: 0, deductions: [],
    loans: [] };
}

export interface JoinerSlip { payslip: Payslip; trace: TraceLine[] }

export function joinerSlip(h: NewHire, probationEnds: string):
  JoinerSlip {
  const r = calculatePayslip(inputOf(h, probationEnds),
    DEFAULT_PAYROLL_PACKS);
  return { payslip: r.value, trace: r.trace };
}

export function joinerPayslipView(h: NewHire, probationEnds: string,
  scope: { en: string; ar: string }): PayslipView {
  const p = joinerSlip(h, probationEnds).payslip;
  const code = (id: string): string | null =>
    id.includes("#") ? id.split("#")[1] ?? null : null;
  return { id: joinerSlipId(h.id), employeeId: h.id,
    month: `${p.year}-${String(p.month).padStart(2, "0")}`,
    payStart: p.payStart, payEnd: p.payEnd, daysInPeriod: p.daysInPeriod,
    unpaidDays: p.unpaidDays,
    lines: [...p.earnings.map((l) => ({ traceId: l.traceId,
      group: "earning" as const, engineLabel: l.label, kind: l.kind,
      code: code(l.traceId), amountFils: l.amount })),
    ...p.deductions.map((l) => ({ traceId: l.traceId,
      group: "deduction" as const, engineLabel: l.label, kind: l.kind,
      code: code(l.traceId), amountFils: l.amount }))],
    grossFils: p.gross, deductionsFils: p.totalDeductions,
    netFils: p.net, grossTraceId: "earn.gross",
    deductionsTraceId: "ded.total", netTraceId: "pay.net",
    pension: null, held: null, rulesScope: scope };
}

const STATUSES: readonly SourceStatus[] = ["official", "secondary",
  "convention", "unsourced"];

/** One trace line of a joiner's payslip for the shared explain panel. */
export function joinerExplain(h: NewHire, probationEnds: string,
  traceId: string, title: string, lang: "en" | "ar", subject: string,
  scope: string): Explanation {
  const { payslip, trace } = joinerSlip(h, probationEnds);
  const line = trace.find((l) => l.id === traceId) ?? trace[0]!;
  const money = MONEY_IDS.includes(baseId(line.id)) &&
    /^-?\d+$/.test(line.result);
  const rules: ExplainRule[] = line.rules.map((r) => ({
    text: `${r.key}: ${r.value}`,
    status: STATUSES.find((x) => x === r.status) ?? "unsourced",
    statusLabel: null, citation: null }));
  return { id: `payslip:${joinerSlipId(h.id)}:${line.id}`, title,
    subject, summary: explainTrace([line], lang),
    result: { label: title, value: money
      ? { kind: "money", fils: fils(BigInt(line.result)) }
      : { kind: "text", text: line.result } },
    inputs: Object.entries(line.inputs).map(([k, v]) => ({ label: k,
      value: { kind: "text" as const, text: v },
      from: "Employee record" })),
    rules, steps: [{ text: line.formula }],
    notComputed: payslip.notComputed, scope };
}

/** Annual leave for a joiner: the same monthly accrual as the demo's
 * policy (30 days a year, from the first month, part year pro rata). */
export function joinerBalance(h: NewHire, asOf: string): AnnualBalance {
  const accrued = h.startOn > asOf ? 0 : accruedHalves(
    { accrual: "monthly", annualDays: 30, joiningYearProRata: true },
    h.startOn, 2026, asOf);
  const b = balanceHalves({ accruedHalves: accrued, carriedHalves: 0,
    carriedExpiresOn: null, adjustmentHalves: 0, taken: [],
    pendingHalves: 0, asOf });
  return { employeeId: h.id, year: 2026, accruedHalves: accrued,
    takenHalves: 0, pendingHalves: 0, availableDays: b.availableHalves / 2,
    basis: null };
}
