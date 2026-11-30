import { tenantCompany } from "../tenant/company";
import type { RunPerson } from "./model";

type DemoCompany = ReturnType<typeof tenantCompany>;

/**
 * The run's people as the pension model reads them: each payslip's
 * input and the run's own payslip (made without pension), the person's
 * site and names. The demo run is static, so this is built once per
 * company and kept.
 */
export function runPeopleOf(c: DemoCompany): RunPerson[] {
  const out: RunPerson[] = [];
  for (const s of c.payRun.payslips) {
    const e = c.employees.find((x) => x.id === s.employeeId);
    if (e === undefined) continue;
    out.push({ employeeId: e.id, name: { en: e.fullName,
      ar: e.fullNameAr ?? e.fullName }, site: e.location,
    national: e.workerClass === "uae-national",
    gccNational: e.workerClass === "gcc-national", input: s.input,
    payslip: s.payslip });
  }
  return out;
}

const kept = new WeakMap<DemoCompany, RunPerson[]>();

/** The run of the tenant's company, with its month. */
export function runOfTenant(): { people: RunPerson[]; year: number;
  month: number } {
  const c = tenantCompany();
  let people = kept.get(c);
  if (people === undefined) {
    people = runPeopleOf(c);
    kept.set(c, people);
  }
  return { people, year: c.payRun.year, month: c.payRun.month };
}
