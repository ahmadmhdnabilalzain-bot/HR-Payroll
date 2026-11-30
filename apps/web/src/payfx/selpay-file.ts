import { totalsOf, type DemoCompany } from "@payroll/demo-data";
import { buildSif } from "@payroll/demo-data/sif";
import { fils, type Fils } from "@payroll/engine";

/**
 * The company with part of some nets held for later (PAY-049): the
 * salary file is rebuilt through packages/wps with each split person's
 * payslip paying only the part now. The held part is taken off the
 * fixed pay first, as a deduction is (wps from-payslip), so fixed plus
 * variable still equals what the file pays. The pay run itself, its
 * net, gross and records, is NOT changed: the person earned all of it.
 * Loaded with the pay engine chunk only (payfx/engine.ts).
 */
export function splitCompany(c: DemoCompany,
  cuts: ReadonlyMap<string, Fils>): DemoCompany {
  if (cuts.size === 0) return c;
  const payslips = c.payRun.payslips.map((s) => {
    const held = cuts.get(s.employeeId);
    return held === undefined || !s.sif.included ? s
      : { ...s, payslip: { ...s.payslip,
        totalDeductions: fils(s.payslip.totalDeductions + held),
        net: fils(s.payslip.net - held) } };
  });
  const sif = buildSif(c.company, c.employees,
    { ...c.payRun, payslips, totals: totalsOf(payslips) }, c.salaryRoute);
  return { ...c, sif };
}
