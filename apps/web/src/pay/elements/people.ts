import {
  employedIn,
  payslipInput,
  payslipWithoutPension,
  type DemoEmployee,
} from "@payroll/demo-data";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  type Allowance,
  type Fils,
  type PayslipInput,
} from "@payroll/engine";
import { demoCompany } from "../../tenant/company";
import { monthKeyOf } from "./model";

/**
 * The company's people as these pages need them, and the next run's
 * gross through the same engine steps every payslip uses
 * (calculatePayslip, or its steps without pension for nationals). A
 * lazy chunk (load.ts): it builds the demo company.
 */
export interface ElPerson {
  id: string;
  national: boolean;
  joiningDate: string;
  leavingDate: string | null;
  basic: Fils;
  allowances: readonly Allowance[];
}

export interface Restructure { basic: Fils; allowances: Allowance[] }

export interface ElPeople {
  run: { year: number; month: number; key: string };
  next: { year: number; month: number; key: string };
  person(id: string): ElPerson | undefined;
  nationals(): ElPerson[];
  /** The next run's gross without and with the elements; null when the
   * person is not on that run. */
  nextGross(id: string, add: readonly Allowance[],
    restructure: Restructure | null): { before: Fils; after: Fils } | null;
}

const toPerson = (e: DemoEmployee): ElPerson => ({ id: e.id,
  national: e.workerClass === "uae-national", joiningDate: e.joiningDate,
  leavingDate: e.leavingDate, basic: e.basicMonthly,
  allowances: e.allowances });

function grossOf(e: DemoEmployee, input: PayslipInput): Fils {
  return e.workerClass === "uae-national"
    ? payslipWithoutPension(input).value.gross
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value.gross;
}

export function buildElPeople(): ElPeople {
  const c = demoCompany();
  const { year, month } = c.payRun;
  const next = month === 12 ? { year: year + 1, month: 1 }
    : { year, month: month + 1 };
  const byId = new Map(c.employees.map((e) => [e.id, e]));
  return {
    run: { year, month, key: monthKeyOf(year, month) },
    next: { ...next, key: monthKeyOf(next.year, next.month) },
    person: (id) => {
      const e = byId.get(id);
      return e === undefined ? undefined : toPerson(e);
    },
    nationals: () => c.employees.filter((e) =>
      e.workerClass === "uae-national").map(toPerson),
    nextGross: (id, add, restructure) => {
      const e = byId.get(id);
      if (e === undefined || !employedIn(e, next.year, next.month)) {
        return null;
      }
      const input = payslipInput(e, next);
      const before = grossOf(e, input);
      const base = restructure === null ? input : { ...input,
        employee: { ...input.employee, basicMonthly: restructure.basic,
          allowances: restructure.allowances } };
      const after = grossOf(e, { ...base, employee: { ...base.employee,
        allowances: [...base.employee.allowances, ...add] } });
      return { before, after };
    },
  };
}
