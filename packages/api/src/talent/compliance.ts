import type {
  AssignmentStatus,
  ComplianceRow,
  ComplianceStatus,
  Course,
  TrainingRequirement,
} from "@payroll/contract";
import { addDays, addMonthsClamped, daysBetween } from "@payroll/engine";
import { inTrainingAudience } from "./training-audience";

/** Pure inputs: "today" is the Dubai date. */
export interface ComplianceInput {
  today: string;
  dueSoonDays: number;
  employees: { employeeId: string; name: string; departmentId: string | null;
    jobTitle: string; joiningDate: string; active: boolean }[];
  /** Active requirements only. */
  requirements: TrainingRequirement[];
  courses: Course[];
  assignments: { employeeId: string; courseId: string;
    status: AssignmentStatus; completedOn: string | null }[];
}

type Emp = ComplianceInput["employees"][number];

const requiredBy = (e: Emp, r: TrainingRequirement) => addDays(
  e.joiningDate > r.createdOn ? e.joiningDate : r.createdOn,
  r.dueWithinDays);

/** Renewing before not, then shorter renewal, earlier due, smaller id. */
function strictest(e: Emp, rs: TrainingRequirement[]): TrainingRequirement {
  const key = (r: TrainingRequirement) => [r.renewEveryMonths === null
    ? 1 : 0, r.renewEveryMonths ?? 0, requiredBy(e, r), r.id] as const;
  return [...rs].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    for (let i = 0; i < x.length; i++) {
      if (x[i]! < y[i]!) return -1;
      if (x[i]! > y[i]!) return 1;
    }
    return 0;
  })[0]!;
}

function statusOf(i: ComplianceInput, r: TrainingRequirement, due: string,
  mine: ComplianceInput["assignments"]) {
  const done = mine.filter((a) => a.status === "completed" &&
    a.completedOn !== null).map((a) => a.completedOn!).sort();
  const last = done.at(-1) ?? null;
  if (last === null) {
    const status: ComplianceStatus = mine.some((a) => a.status === "waived")
      ? "waived" : i.today > due ? "overdue" : "pending";
    return { status, completedOn: null, validUntil: null };
  }
  if (r.renewEveryMonths === null) {
    return { status: "compliant" as const, completedOn: last,
      validUntil: null };
  }
  const until = addMonthsClamped(last, r.renewEveryMonths);
  const status: ComplianceStatus = i.today > until ? "expired"
    : daysBetween(i.today, until) <= i.dueSoonDays ? "due-soon"
      : "compliant";
  return { status, completedOn: last, validUntil: until };
}

/** One row per (active employee, required course). Pure. */
export function computeCompliance(i: ComplianceInput): ComplianceRow[] {
  const rows: ComplianceRow[] = [];
  for (const e of i.employees.filter((x) => x.active)) {
    const apply = i.requirements.filter((r) =>
      inTrainingAudience(r.audience, e));
    for (const courseId of [...new Set(apply.map((r) => r.courseId))]) {
      const r = strictest(e, apply.filter((x) => x.courseId === courseId));
      const course = i.courses.find((c) => c.id === courseId);
      const due = requiredBy(e, r);
      const mine = i.assignments.filter((a) => a.employeeId === e.employeeId
        && a.courseId === courseId);
      rows.push({ employee: { employeeId: e.employeeId, name: e.name },
        departmentId: e.departmentId, jobTitle: e.jobTitle, courseId,
        courseTitle: course?.title ?? "", requirementId: r.id,
        requiredBy: due, ...statusOf(i, r, due, mine) });
    }
  }
  const k = (r: ComplianceRow) => `${r.employee.name}\u0000${r.courseTitle}` +
    `\u0000${r.employee.employeeId}\u0000${r.courseId}`;
  return rows.sort((a, b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0);
}
