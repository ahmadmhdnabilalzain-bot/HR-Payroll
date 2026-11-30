import {
  payslipWithoutPension,
} from "@payroll/demo-data";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  loadPayrollParams,
  maternitySteps,
  PAYROLL_PACKS,
  selectPack,
  sickSteps,
  type Absence,
  type Fils,
  type LeaveSteps,
  type Payslip,
  type PayslipInput,
} from "@payroll/engine";
import { demoCompany } from "../tenant/company";

/**
 * The engine part of the pay impact notice (24bb), a lazy chunk like
 * payfx/engine.ts. Every figure is a payslip from `calculatePayslip`
 * (or the nationals' steps without pension), computed twice: as the
 * run has it, and without any absence. Nothing is worked out by hand
 * but one subtraction of fils.
 */
export interface BasePerson {
  employeeId: string;
  input: PayslipInput;
  slip: Payslip;
  /** The same month with no absence at all. */
  fullSlip: Payslip;
  national: boolean;
  sick: LeaveSteps | null;
  maternity: LeaveSteps | null;
  unpaidAbsenceDays: number;
}

export interface AbsenceFx {
  year: number;
  month: number;
  people: ReadonlyMap<string, BasePerson>;
  /** The person's payslip with these extra absences, deduplicated by
   * date (an extra unpaid day turns a sick day of the run's payslip
   * on that date unpaid); `sickBefore` and `maternityBefore` are the
   * days used earlier in the leave year. */
  withAbsences(employeeId: string, extra: readonly Absence[],
    sickBefore: number, maternityBefore: number): BasePerson | null;
}

const national = (c: { workerClass: string }): boolean =>
  c.workerClass === "uae-national";

function slipOf(isNational: boolean, input: PayslipInput): Payslip {
  return isNational ? payslipWithoutPension(input).value
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value;
}

function build(isNational: boolean, input: PayslipInput): BasePerson & {
  employeeId: string } {
  const on = `${input.year}-${String(input.month).padStart(2, "0")}-01`;
  const p = loadPayrollParams(selectPack(PAYROLL_PACKS, on), undefined);
  const slip = slipOf(isNational, input);
  return { employeeId: "", input, slip,
    fullSlip: input.absences.length === 0 ? slip
      : slipOf(isNational, { ...input, absences: [] }),
    national: isNational, sick: sickSteps(input, p),
    maternity: maternitySteps(input, p),
    unpaidAbsenceDays: input.absences.filter((a) => a.kind === "unpaid")
      .length };
}

export function buildAbsenceFx(): AbsenceFx {
  const c = demoCompany();
  const people = new Map<string, BasePerson>();
  for (const x of c.payRun.payslips) {
    const e = c.employees.find((y) => y.id === x.employeeId);
    if (e === undefined) continue;
    // The run's own payslip, so the base never differs from the run.
    people.set(x.employeeId, { ...build(national(e), x.input),
      slip: x.payslip, employeeId: x.employeeId });
  }
  const cache = new Map<string, BasePerson>();
  return { year: c.payRun.year, month: c.payRun.month, people,
    withAbsences(id, extra, sickBefore, maternityBefore) {
      const base = people.get(id);
      if (base === undefined) return null;
      if (extra.length === 0) return base;
      const key = JSON.stringify([id, extra, sickBefore, maternityBefore]);
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      const have = new Set(base.input.absences.map((a) => a.date));
      // A base sick day the case page found unpaid (misconduct) turns
      // unpaid; any other date already in the run's payslip stays.
      const flip = new Set(extra.filter((a) => a.kind === "unpaid")
        .map((a) => a.date));
      const input: PayslipInput = { ...base.input,
        absences: [...base.input.absences.map((a) =>
          a.kind === "sick" && flip.has(a.date)
            ? { date: a.date, kind: "unpaid" as const } : a),
        ...extra.filter((a) => !have.has(a.date))],
        sickDaysUsedBefore: sickBefore,
        maternityDaysUsedBefore: maternityBefore };
      const out = { ...build(base.national, input), employeeId: id };
      cache.set(key, out);
      return out;
    } };
}

/** What the person is short of a full month, one subtraction. */
export const shortOf = (p: BasePerson): Fils =>
  (p.fullSlip.net - p.slip.net) as Fils;
