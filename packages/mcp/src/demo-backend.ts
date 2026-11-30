import type { Seat } from "@payroll/ai";
import { approvalsInbox, buildDemoCompany, DEMO_LABELS, explainPayslip,
  isDemoLabelKey, payslipByEmployee } from "@payroll/demo-data";
import type { DemoCompany, DemoEmployee } from "@payroll/demo-data";
import type { McpBackend, PersonRecord, ReportEntry } from "./backend";
import type { SeatContext } from "./contract";
import catalogue from "./report-catalogue.json";

let cached: DemoCompany | undefined;
/** Built once, on first use (pure, fictional 'Zarqan Demo Bank'). */
const company = (): DemoCompany => (cached ??= buildDemoCompany());

const en = (key: string): string => isDemoLabelKey(key)
  ? DEMO_LABELS.en[key] : key;

/**
 * Who decides a person's requests. Mirrors `approverIn` in
 * apps/web/src/demo/data/people.ts (the web's reports-to): the most
 * senior person of the same department, same location first; when that
 * is the person themself, the HR manager decides instead.
 */
function approverIn(es: readonly DemoEmployee[], id: string): string {
  const e = es.find((x) => x.id === id);
  if (e === undefined) throw new Error(`no employee ${id}`);
  const senior = es.filter((x) => x.departmentId === e.departmentId &&
    x.grade > e.grade && x.leavingDate === null)
    .sort((a, b) => b.grade - a.grade);
  const local = senior.filter((x) => x.location === e.location);
  const gm = es.find((x) => x.jobKey === "general-manager")?.id
    ?? "emp-001";
  const pick = (local[0] ?? senior[0])?.id ?? gm;
  if (pick !== id) return pick;
  const hr = es.find((x) => x.jobKey === "hr-manager");
  if (hr === undefined) throw new Error("DEMO_NO_HR_MANAGER");
  return hr.id;
}

/**
 * The person each seat stands for: the same mapping as `personas` in
 * apps/web/src/demo/data/people.ts (`adaptPeople`).
 */
export function demoSeat(seat: Seat, hideAmounts = false): SeatContext {
  const c = company();
  const run = c.approvals.find((a) => a.kind === "pay-run");
  const employee = c.employees.find((e) => e.cases.includes("overtime"));
  const it = c.employees.find((e) => e.jobKey === "it-manager");
  if (run === undefined || employee === undefined || it === undefined) {
    throw new Error("DEMO_NO_PERSONAS");
  }
  const personId = { hr: run.makerEmployeeId, gm: run.checkerEmployeeId,
    employee: employee.id, it: it.id,
    manager: approverIn(c.employees, employee.id) }[seat];
  return { seat, personId, hideAmounts };
}

function personOf(c: DemoCompany, e: DemoEmployee): PersonRecord {
  const dept = c.departments.find((d) => d.id === e.departmentId);
  return { id: e.id, number: e.number,
    name: { en: e.fullName, ar: e.fullNameAr },
    department: dept === undefined ? "" : en(dept.labelKey),
    job: en(`job.${e.jobKey}`), email: e.email,
    location: en(`location.${e.location}`), nationality: e.nationality,
    joiningDate: e.joiningDate, approverId: approverIn(c.employees, e.id) };
}

export function createDemoBackend(): McpBackend {
  let people: PersonRecord[] | undefined;
  return {
    asOf: () => company().asOf,
    people: () => (people ??= company().employees
      .map((e) => personOf(company(), e))),
    leaveBalance(personId) {
      const b = company().leaveBalances.find((x) =>
        x.employeeId === personId && x.leaveTypeId === "lt-annual");
      if (b === undefined) return null;
      return { year: b.year, accruedDays: b.accruedHalves / 2,
        takenDays: b.takenHalves / 2, pendingDays: b.pendingHalves / 2,
        availableDays: b.availableDays };
    },
    payslip(personId) {
      const c = company();
      const s = payslipByEmployee(c, personId);
      if (s === null) return null;
      const p = s.payslip;
      const why = new Map(explainPayslip(c, s.id).map((x) =>
        [x.line.id, x.steps.filter((t) => t.startsWith("Rule ") ||
          t.startsWith("Formula")).concat(x.text.en)]));
      const line = (group: "earning" | "deduction") =>
        (l: { traceId: string; label: string; amount: bigint }) =>
          ({ id: l.traceId, group, label: l.label, fils: l.amount,
            rule: why.get(l.traceId) ?? [] });
      return { month: `${p.year}-${String(p.month).padStart(2, "0")}`,
        lines: [...p.earnings.map(line("earning")),
          ...p.deductions.map(line("deduction"))],
        grossFils: p.gross, deductionsFils: p.totalDeductions,
        netFils: p.net };
    },
    approvals: (checkerId) => approvalsInbox(company(), checkerId)
      .map((a) => ({ id: a.id, kind: a.kind, title: en(a.titleKey),
        requestedOn: a.requestedOn, employeeId: a.employeeId,
        amountFils: a.amount })),
    reports: () => catalogue as ReportEntry[],
  };
}
