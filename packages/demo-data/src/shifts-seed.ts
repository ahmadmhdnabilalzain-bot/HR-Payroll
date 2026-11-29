/**
 * Shifts: the fictional bank's branches, who works where in which
 * role, the coverage rules, the pattern assignments and the sample
 * requests the demo opens with. All FICTIONAL and fixed. Hours,
 * minimums and budgets are company-entered samples, not law.
 */
import { AS_OF, isWorkingDay } from "./calendar";
import type { Person, PatternAssignment, RoleKey } from "./shifts-core";
import type { CoverageRule } from "./shifts-cover";
import type { DemoCompany, DemoEmployee } from "./types";
import { holidays } from "./wpd-templates";

/** The roster's first Monday, and how many weeks it covers. */
export const ROSTER_FROM = "2026-11-02";
export const ROSTER_WEEKS = 8;
/** Weeks up to this Monday are already published (the first week). */
export const PUBLISHED_UNTIL = "2026-11-02";

export interface BranchDef {
  id: string;
  name: string;
  /** The branch as a cost centre (a second dimension to departments). */
  costCentre: string;
  /** The employee `location` value this branch is. */
  location: string;
  managerId: string;
  managerRole: string;
}

export const BRANCHES: readonly BranchDef[] = [
  { id: "hq", name: "Head office", costCentre: "BR-100",
    location: "hq-abu-dhabi", managerId: "emp-016",
    managerRole: "Operations manager" },
  { id: "kha", name: "Khalidiya branch", costCentre: "BR-210",
    location: "br-khalidiya", managerId: "emp-003",
    managerRole: "Branch manager" },
  { id: "aln", name: "Al Ain branch", costCentre: "BR-220",
    location: "br-al-ain", managerId: "emp-004",
    managerRole: "Branch manager" },
];

export const branchDef = (id: string): BranchDef => {
  const b = BRANCHES.find((x) => x.id === id);
  if (b === undefined) throw new Error(`BRANCH_UNKNOWN ${id}`);
  return b;
};

export const branchOfLocation = (loc: string): string =>
  BRANCHES.find((b) => b.location === loc)?.id ?? "hq";

export const ROLE_WORD: Record<RoleKey, string> = { manager: "Branch manager",
  service: "Customer service", teller: "Teller", payments: "Payments desk",
  ops: "Operations", "ops-lead": "Operations lead", office: "Office" };

/** Job to the role it fills and the roles it is trained to cover. */
const ROLES: Record<string, [RoleKey, RoleKey[]]> = {
  "branch-manager": ["manager", []],
  "customer-service-officer": ["service", ["teller"]],
  teller: ["teller", ["service"]],
  "payments-officer": ["payments", ["teller"]],
  "operations-officer": ["ops", ["payments"]],
  "operations-manager": ["ops-lead", []],
};

export function shiftPeople(c: DemoCompany): Person[] {
  return c.employees.filter((e) => e.leavingDate === null &&
    e.joiningDate <= ROSTER_FROM).map((e) => {
    const [role, canCover] = ROLES[e.jobKey] ?? ["office", []];
    return { id: e.id, name: e.fullName, branchId:
      branchOfLocation(e.location), role, canCover };
  });
}

export const employeeMap = (c: DemoCompany):
  ReadonlyMap<string, DemoEmployee> =>
  new Map(c.employees.map((e) => [e.id, e]));

const WD = [0, 1, 2, 3, 4];
const DAY: [number, number] = [480, 1020];

const rule = (branchId: string, role: RoleKey, label: string,
  from: number, to: number, min: number, max: number): CoverageRule =>
  ({ id: `${branchId}-${role}-${String(from)}`, branchId, role, label,
    days: WD, from, to, min, max });

const branchRules = (b: string): CoverageRule[] => [
  rule(b, "manager", "Branch manager", DAY[0], DAY[1], 1, 1),
  rule(b, "service", "Customer service", DAY[0], DAY[1], 1, 1),
  rule(b, "teller", "Counter, opening", 480, 660, 1, 1),
  rule(b, "teller", "Counter, busy hours", 660, 900, 2, 2),
  rule(b, "teller", "Counter, closing", 900, 1020, 1, 2),
];

/** Minimum and most heads per role per hour (company-entered). */
export const COVERAGE_RULES: readonly CoverageRule[] = [
  ...branchRules("kha"), ...branchRules("aln"),
  rule("hq", "ops-lead", "Operations lead", DAY[0], DAY[1], 1, 1),
  rule("hq", "payments", "Payments desk, morning", 480, 660, 1, 3),
  rule("hq", "payments", "Payments desk, cut-off hours", 660, 1020, 2, 3),
];

let seq = 0;
const a = (target: PatternAssignment["target"], patternId: string,
  offsetWeeks: number, staggerWeeks: number): PatternAssignment =>
  ({ id: `pa-${String((seq += 1))}`, target, patternId,
    startMonday: ROSTER_FROM, offsetWeeks, staggerWeeks });
const grp = (branchId: string, role: RoleKey): PatternAssignment["target"] =>
  ({ type: "group", branchId, role });

export const SEED_ASSIGNMENTS: readonly PatternAssignment[] = [
  a(grp("kha", "manager"), "P-FIXED", 0, 0),
  a(grp("kha", "service"), "P-FIXED", 0, 0),
  a(grp("kha", "teller"), "P-ROT3", 0, 1),
  a(grp("aln", "manager"), "P-FIXED", 0, 0),
  a(grp("aln", "service"), "P-FIXED", 0, 0),
  a(grp("aln", "teller"), "P-ROT3", 0, 2),
  a(grp("hq", "office"), "P-FIXED", 0, 0),
  a(grp("hq", "ops"), "P-FIXED", 0, 0),
  a(grp("hq", "ops-lead"), "P-FIXED", 0, 0),
  a(grp("hq", "payments"), "P-PAYLATE", 0, 1),
  a({ type: "person", id: "emp-030" }, "P-NIGHT", 0, 0),
  a({ type: "person", id: "emp-031" }, "P-NIGHT", 1, 0),
];

/** What people said they cannot work (their own entry). */
export const SEED_AWAY: readonly { employeeId: string; date: string;
  note: string }[] = [
  { employeeId: "emp-008", date: "2026-11-12", note: "Dentist, morning" },
  { employeeId: "emp-017", date: "2026-11-12", note: "Family event" },
  { employeeId: "emp-003", date: "2026-11-16",
    note: "Training at head office" },
  { employeeId: "emp-010", date: "2026-11-19", note: "Child's school day" },
];

export interface OpenShiftSeed {
  id: string;
  branchId: string;
  date: string;
  shiftId: string;
  role: RoleKey;
  reason: string;
}

/** Open shifts the demo opens with (a rest day, a late, a cut-off). */
export const SEED_OPEN: readonly OpenShiftSeed[] = [
  { id: "os-1", branchId: "kha", date: "2026-11-14", shiftId: "S-SAT",
    role: "teller", reason: "Saturday morning counter for salary-day " +
      "queues" },
  { id: "os-2", branchId: "aln", date: "2026-11-26", shiftId: "S-LATE",
    role: "teller", reason: "Late opening before month end" },
  { id: "os-3", branchId: "hq", date: "2026-11-26", shiftId: "S-LATE",
    role: "payments", reason: "Month-end payments cut-off" },
];

export interface ClaimSeed {
  id: string;
  openId: string;
  employeeId: string;
  kind: "claim" | "bid";
  note: string;
  on: string;
}

export const SEED_CLAIMS: readonly ClaimSeed[] = [
  { id: "cl-1", openId: "os-1", employeeId: "emp-008", kind: "claim",
    note: "I can take it.", on: "2026-10-26" },
  { id: "cl-2", openId: "os-1", employeeId: "emp-007", kind: "bid",
    note: "Happy to, if the pay is the rest-day rate.", on: "2026-10-26" },
];

export interface SwapSeed {
  id: string;
  fromId: string;
  toId: string;
  date: string;
  reason: string;
  on: string;
}

export const SEED_SWAPS: readonly SwapSeed[] = [
  { id: "shsw-1", fromId: "emp-007", toId: "emp-008", date: "2026-11-05",
    reason: "A family appointment.", on: "2026-10-26" },
  { id: "shsw-2", fromId: "emp-010", toId: "emp-009", date: "2026-11-04",
    reason: "A morning class.", on: "2026-10-27" },
];

export interface LoanSeed {
  id: string;
  employeeId: string;
  fromBranch: string;
  toBranch: string;
  from: string;
  to: string;
  note: string;
}

/** Rafiq Hossain worked at Al Ain for a week in October. */
export const SEED_LOANS: readonly LoanSeed[] = [
  { id: "ln-1", employeeId: "emp-018", fromBranch: "hq", toBranch: "aln",
    from: "2026-10-12", to: "2026-10-16",
    note: "Covered the counter while a teller was on a course." },
];

/** Sample public holidays (names), looked up once. */
const HOL = holidays();
export const holidayName = (date: string): string | null =>
  HOL.find((h) => h.from <= date && date <= h.to)?.name ?? null;

export { AS_OF, isWorkingDay };
