import { buildAttendance, buildTimesheets } from "./attendance";
import { AS_OF } from "./calendar";
import { buildNationalities } from "./compliance";
import { FAKE_EMPLOYER_ID, FAKE_ROUTING_CODE } from "./fake-ids";
import {
  ANNUAL_POLICY,
  buildLeaveBalances,
  buildLeaveRequests,
  LEAVE_TYPES,
} from "./leave";
import { headcountTextOf } from "./notes";
import { buildPayRun } from "./payroll";
import { seededRng } from "./rng";
import { buildRoster, DEPARTMENTS } from "./roster";
import { buildSif } from "./sif";
import type { DemoCompany, SalaryRoute } from "./types";
import { activeWorkforce } from "./workforce";
import { buildApprovals, buildDocuments, buildExpenses } from "./workplace";

export const DEFAULT_SEED = 2026;

/** Shown with every figure's source. One place, so it can change. */
export const RULES_SCOPE = "Based on UAE mainland rules, as we read them";

export { DEMO_BANK } from "./workforce";

export interface DemoOptions {
  /** `wps` when left out, as every test before tenants expects. */
  salaryRoute?: SalaryRoute;
}

/**
 * The company of the active workforce (workforce.ts): the tenant's own
 * name and emirate; the codes are the demo's fake ones. The default
 * identity is the shipped demo company.
 */
function companyOf(): DemoCompany["company"] {
  const w = activeWorkforce();
  return { id: w.seed.companyId, name: w.identity.name,
    nameAr: w.identity.nameAr, fictional: true,
    emirate: w.identity.emirate, employerId: FAKE_EMPLOYER_ID,
    bankRoutingCode: FAKE_ROUTING_CODE };
}

/**
 * The whole demo company from one seed, the active workforce's (the
 * default unless the host chose another): pure TypeScript for the
 * browser, no clock, network or unseeded randomness. Every payslip,
 * total, SIF line and balance comes from the engine or packages/wps.
 */
export function buildDemoCompany(seed: number = DEFAULT_SEED,
  options: DemoOptions = {}): DemoCompany {
  const salaryRoute = options.salaryRoute ?? "wps";
  const rng = seededRng(seed);
  const employees = buildRoster(rng);
  const leaveRequests = buildLeaveRequests(employees);
  const leaveBalances = buildLeaveBalances(employees, leaveRequests);
  const payRun = buildPayRun(employees, leaveRequests,
    ANNUAL_POLICY.annualDays);
  const company = companyOf();
  const attendance = buildAttendance(employees, rng, leaveRequests);
  const expenses = buildExpenses();
  return { salaryRoute, seed, fake: true, company, asOf: AS_OF,
    rulesScope: RULES_SCOPE, departments: [...DEPARTMENTS], employees,
    payRun, sif: buildSif(company, employees, payRun, salaryRoute),
    leaveTypes: [...LEAVE_TYPES], leaveRequests, leaveBalances,
    attendance, timesheets: buildTimesheets(attendance), expenses,
    approvals: buildApprovals(employees, leaveRequests, expenses, payRun),
    documents: buildDocuments(employees),
    nationalities: { ...buildNationalities(employees),
      headcountText: headcountTextOf(employees, payRun, AS_OF) } };
}
