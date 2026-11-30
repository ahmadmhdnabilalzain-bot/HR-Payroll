import { daysBetween } from "../dates";
import { LEAVE_PACKS } from "../rules/leave-pack";
import { requireParam, selectPack } from "../rules/select";
import { traceRule, type TraceBuilder } from "../trace";
import type { TraceRule } from "../trace-types";
import type { PayrollParams } from "./params";
import { sickProbationFlag } from "./review-flags";
import type {
  AbsenceKind,
  PayslipFlag,
  PayslipInput,
  PayWindow,
} from "./types";

export interface LeaveSteps { fullPay: number; halfPay: number;
  unpaid: number; beyond: number; probation: number;
  usedAfter: number }
export interface DayAccount { employedDays: number;
  unpaidDays: number; halfPayDays: number; paidHalfDays: bigint;
  totalHalfDays: bigint; sick: LeaveSteps | null;
  maternity: LeaveSteps | null; companion: LeaveSteps | null;
  flags: PayslipFlag[] }

/** Last ordinal (days used this year) of each pay step. */
export interface StepEnds { fullEnd: number; halfEnd: number;
  unpaidEnd: number }

export type DayBand = "full" | "half" | "unpaid" | "beyond";

/** The pay band of the n-th day used in the year (1 is the first). */
export function bandAt(n: number, s: StepEnds): DayBand {
  if (n <= s.fullEnd) return "full";
  if (n <= s.halfEnd) return "half";
  return n <= s.unpaidEnd ? "unpaid" : "beyond";
}

function datesOf(input: PayslipInput, kind: AbsenceKind): string[] {
  return input.absences.filter((a) => a.kind === kind)
    .map((a) => a.date).sort();
}

/** Days in date order; probation days are unpaid and not counted. */
export function stepDays(days: string[], usedBefore: number, s: StepEnds,
  probationEnd: string | null): LeaveSteps {
  const r = { fullPay: 0, halfPay: 0, unpaid: 0, beyond: 0, probation: 0,
    usedAfter: usedBefore };
  for (const day of days) {
    if (probationEnd !== null && day <= probationEnd) {
      r.probation += 1;
      continue;
    }
    r.usedAfter += 1;
    const band = bandAt(r.usedAfter, s);
    if (band === "full") r.fullPay += 1;
    else if (band === "half") r.halfPay += 1;
    else if (band === "unpaid") r.unpaid += 1;
    else r.beyond += 1;
  }
  return r;
}

export function sickSteps(input: PayslipInput, p: PayrollParams):
  LeaveSteps | null {
  const days = datesOf(input, "sick");
  if (days.length === 0) return null;
  const full = Number(p.sickFullPayDays.v);
  const s = { fullEnd: full, halfEnd: full + Number(p.sickHalfPayDays.v),
    unpaidEnd: Number(p.sickMaxDays.v) };
  const probation = p.sickPaidInProbation.v ? null
    : input.employee.probationEndDate;
  return stepDays(days, input.sickDaysUsedBefore, s, probation);
}

export function maternitySteps(input: PayslipInput, p: PayrollParams):
  LeaveSteps | null {
  const days = datesOf(input, "maternity");
  if (days.length === 0) return null;
  const full = Number(p.maternityFullPayDays.v);
  const half = full + Number(p.maternityHalfPayDays.v);
  const s = { fullEnd: full, halfEnd: half,
    unpaidEnd: half + Number(p.maternityUnpaidExtraDays.v) };
  return stepDays(days, input.maternityDaysUsedBefore, s, null);
}

/**
 * Art 30(4): after maternity leave, 30 days with full pay for a sick or
 * disabled child needing a companion, then 30 days without pay. The two
 * numbers are read from the leave pack (DL33_ART30_4), nothing else.
 * Days past the 60 are unpaid and flagged.
 */
export function companionSteps(input: PayslipInput, payStart: string):
  { steps: LeaveSteps; rules: TraceRule[]; max: number } | null {
  const days = datesOf(input, "companion");
  if (days.length === 0) return null;
  const pack = selectPack(LEAVE_PACKS, payStart);
  const full = requireParam(pack, "leaveCompanionFullPayDays");
  const unpaid = requireParam(pack, "leaveCompanionUnpaidDays");
  const f = Number(full.value);
  const max = f + Number(unpaid.value);
  const steps = stepDays(days, input.companionDaysUsedBefore ?? 0,
    { fullEnd: f, halfEnd: f, unpaidEnd: max }, null);
  return { steps, rules: [traceRule(full), traceRule(unpaid)], max };
}

function traceLeave(t: TraceBuilder, id: string, label: string,
  l: LeaveSteps, usedBefore: number, rules: TraceRule[]): void {
  t.add({ id, label,
    formula: "each day in date order by its ordinal in the year: full " +
      "pay, then half pay, then unpaid; days beyond the law are unpaid",
    inputs: { fullPay: String(l.fullPay), halfPay: String(l.halfPay),
      unpaid: String(l.unpaid), beyond: String(l.beyond),
      probation: String(l.probation), usedBefore: String(usedBefore),
      usedAfter: String(l.usedAfter) },
    result: String(l.usedAfter), rules });
}

function overMax(code: string, what: string, l: LeaveSteps | null,
  max: bigint): PayslipFlag[] {
  if (l === null || l.beyond === 0) return [];
  return [{ code, message: `${what} beyond the ${max} days in the law ` +
    "is unpaid", detail: { beyond: String(l.beyond),
    max: String(max), usedAfter: String(l.usedAfter) } }];
}

function traceSteps(t: TraceBuilder, input: PayslipInput,
  p: PayrollParams, sick: LeaveSteps | null, mat: LeaveSteps | null): void {
  if (sick !== null) {
    traceLeave(t, "leave.sick", "Sick leave this month", sick,
      input.sickDaysUsedBefore, [p.sickFullPayDays.rule,
        p.sickHalfPayDays.rule, p.sickMaxDays.rule,
        p.sickPaidInProbation.rule]);
  }
  if (mat !== null) {
    traceLeave(t, "leave.maternity", "Maternity leave this month", mat,
      input.maternityDaysUsedBefore, [p.maternityFullPayDays.rule,
        p.maternityHalfPayDays.rule, p.maternityUnpaidExtraDays.rule]);
  }
}

interface Counts { employedDays: number; unpaidDays: number;
  halfPayDays: number; daysInMonth: number }

function halfDays(t: TraceBuilder, p: PayrollParams, c: Counts) {
  const paidHalfDays = BigInt(2 * c.employedDays - 2 * c.unpaidDays -
    c.halfPayDays);
  const totalHalfDays = BigInt(2 * c.daysInMonth);
  t.add({ id: "payroll.days", label: "Paid half-days of the month",
    formula: "2 * employedDays - 2 * unpaidDays - halfPayDays, over " +
      "2 * daysInMonth",
    inputs: { employedDays: String(c.employedDays),
      unpaidDays: String(c.unpaidDays),
      halfPayDays: String(c.halfPayDays) },
    result: `${paidHalfDays}/${totalHalfDays}`,
    rules: [p.prorationBasis.rule, p.paidLeaveBase.rule] });
  return { paidHalfDays, totalHalfDays };
}

const unpaidOf = (l: LeaveSteps | null): number =>
  l === null ? 0 : l.unpaid + l.beyond + l.probation;

/** Paid half-days of the month, after unpaid and half-pay days. */
export function accountDays(input: PayslipInput, w: PayWindow,
  p: PayrollParams, t: TraceBuilder): DayAccount {
  const employedDays = daysBetween(w.payStart, w.payEnd) + 1;
  t.add({ id: "payroll.period", label: "Days in the pay period",
    formula: "payEnd - payStart + 1",
    inputs: { payStart: w.payStart, payEnd: w.payEnd,
      daysInMonth: String(w.daysInMonth) },
    result: String(employedDays),
    rules: [p.prorationBasis.rule, p.maxNormalHoursPerDay.rule] });
  const sick = sickSteps(input, p);
  const maternity = maternitySteps(input, p);
  traceSteps(t, input, p, sick, maternity);
  const comp = companionSteps(input, w.payStart);
  if (comp !== null) {
    traceLeave(t, "leave.companion", "Sick-child leave this month",
      comp.steps, input.companionDaysUsedBefore ?? 0, comp.rules);
  }
  const companion = comp === null ? null : comp.steps;
  const unpaidAbsences = datesOf(input, "unpaid").length +
    input.absences.filter((a) => a.kind === "unpaid")
      .reduce((n, a) => n + (a.extraDays ?? 0), 0);
  const unpaidDays = unpaidAbsences + unpaidOf(sick) +
    unpaidOf(maternity) + unpaidOf(companion);
  const halfPayDays = (sick?.halfPay ?? 0) + (maternity?.halfPay ?? 0);
  const halves = halfDays(t, p, { employedDays, unpaidDays, halfPayDays,
    daysInMonth: w.daysInMonth });
  if (sick !== null && sick.probation > 0) {
    t.add({ id: "leave.sick-probation",
      label: "Sick days in probation are unpaid",
      formula: "sick days on or before the probation end date are " +
        "unpaid and not counted towards the paid sick days",
      inputs: { days: String(sick.probation),
        probationEnd: input.employee.probationEndDate ?? "none",
        paidInProbation: String(p.sickPaidInProbation.v) },
      result: String(sick.probation), rules: [p.sickPaidInProbation.rule] });
  }
  const flags = [
    ...sickProbationFlag(sick, input.employee.probationEndDate),
    ...overMax("SICK_LEAVE_OVER_MAX", "sick leave", sick, p.sickMaxDays.v),
    ...overMax("MATERNITY_LEAVE_OVER_MAX", "maternity leave", maternity,
      p.maternityFullPayDays.v + p.maternityHalfPayDays.v +
      p.maternityUnpaidExtraDays.v),
    ...overMax("COMPANION_LEAVE_OVER_MAX", "sick-child leave", companion,
      BigInt(comp === null ? 0 : comp.max))];
  return { employedDays, unpaidDays, halfPayDays, ...halves, sick,
    maternity, companion, flags };
}
