import {
  LIABILITY_NOTE,
  type DatasetId,
  type DatasetInfo,
  type Period,
} from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import { toMoney, toSignedMoney } from "../db/money";
import { varianceCauses, type GateEmployee } from "../gate/variance";
import { periodBounds } from "../leave/days";
import { DATASET_INFO } from "./dataset-info";

/**
 * Pure report datasets over loaded rows (Plan 11 Task 8). Money is
 * written once with toMoney; totals count current payslips only, so
 * a corrected employee is never counted twice.
 */
export interface SlipRow {
  period: Period;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  department: string | null;
  departmentId: string | null;
  runKind: "regular" | "correction";
  status: "current" | "superseded";
  basic: Fils;
  allowances: Fils;
  oneOffs: Fils;
  gross: Fils;
  net: Fils;
  /** For variance causes (from the run's snapshot). */
  facts: Omit<GateEmployee, "gross" | "employeeId">;
}

export interface LiabilityRow {
  employeeNumber: string;
  employeeName: string;
  joiningDate: string;
  basic: Fils | null;
  gratuity: Fils | null;
  status: "computed" | "not-eligible" | "not-applicable" | "refused";
  reason: string | null;
}

export interface PersonRow {
  department: string | null;
  departmentId: string | null;
  joiningDate: string;
  lastWorkingDate: string | null;
}

export interface AuditRow {
  seq: number; at: string; actorUserId: string | null; action: string;
  entityType: string; entityId: string | null;
}

export interface LoadedRows {
  slips: SlipRow[];
  liability: LiabilityRow[];
  people: PersonRow[];
  audit: AuditRow[];
}

export interface ResolvedFilters {
  periods: Period[];
  asOf: string;
  departmentIds: string[] | null;
}

type Cells = Record<string, string | null>;

export interface DatasetDef {
  info: DatasetInfo;
  build(rows: LoadedRows, f: ResolvedFilters): Cells[];
}

const ym = (p: Period) => `${p.year}-${String(p.month).padStart(2, "0")}`;
const same = (a: Period, b: Period) => a.year === b.year &&
  a.month === b.month;
const money = (f: Fils) => toMoney(f);
const sum = (xs: Fils[]) => fils(xs.reduce((n, x) => n + x, 0n));

function inDept(f: ResolvedFilters, id: string | null): boolean {
  return f.departmentIds === null || (id !== null &&
    f.departmentIds.includes(id));
}

function slipsIn(r: LoadedRows, f: ResolvedFilters, currentOnly: boolean) {
  return r.slips.filter((s) => f.periods.some((p) => same(p, s.period)) &&
    inDept(f, s.departmentId) && (!currentOnly || s.status === "current"));
}

function register(r: LoadedRows, f: ResolvedFilters): Cells[] {
  return slipsIn(r, f, false).map((s) => ({ period: ym(s.period),
    employeeNumber: s.employeeNumber, employeeName: s.employeeName,
    department: s.department, runKind: s.runKind, basic: money(s.basic),
    allowances: money(s.allowances), oneOffs: money(s.oneOffs),
    gross: money(s.gross), net: money(s.net), payslipStatus: s.status }));
}

function costByDepartment(r: LoadedRows, f: ResolvedFilters): Cells[] {
  const groups = new Map<string, SlipRow[]>();
  for (const s of slipsIn(r, f, true)) {
    const k = `${ym(s.period)}|${s.department ?? ""}`;
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  return [...groups.entries()].map(([k, xs]) => ({
    period: k.split("|")[0]!, department: xs[0]!.department,
    headcount: String(xs.length), gross: money(sum(xs.map((x) => x.gross))),
    net: money(sum(xs.map((x) => x.net))),
    employerContributions: "not computed" }));
}

function previousOf(p: Period): Period {
  return p.month === 1 ? { year: p.year - 1, month: 12 }
    : { year: p.year, month: p.month - 1 };
}

function variance(r: LoadedRows, f: ResolvedFilters): Cells[] {
  const current = r.slips.filter((s) => s.status === "current");
  return slipsIn(r, f, true).map((s) => {
    const prev = current.find((x) => x.employeeId === s.employeeId &&
      same(x.period, previousOf(s.period)));
    const causes = varianceCauses({ ...s.facts, employeeId: s.employeeId,
      gross: s.gross }, prev === undefined ? undefined
      : { salaryVersion: prev.facts.salaryVersion });
    return { period: ym(s.period), employeeNumber: s.employeeNumber,
      employeeName: s.employeeName,
      previousGross: prev === undefined ? null : money(prev.gross),
      gross: money(s.gross),
      difference: prev === undefined ? null
        : toSignedMoney(fils(s.gross - prev.gross)),
      causes: causes.join(";") };
  });
}

function liability(r: LoadedRows, f: ResolvedFilters): Cells[] {
  return r.liability.map((x) => ({ asOf: f.asOf,
    employeeNumber: x.employeeNumber, employeeName: x.employeeName,
    joiningDate: x.joiningDate,
    basic: x.basic === null ? null : money(x.basic),
    gratuity: x.gratuity === null ? null : money(x.gratuity),
    status: x.status, reason: x.reason }));
}

function headcount(r: LoadedRows, f: ResolvedFilters): Cells[] {
  const out: Cells[] = [];
  for (const p of f.periods) {
    const { first, last } = periodBounds(p);
    const by = new Map<string, PersonRow[]>();
    for (const e of r.people.filter((x) => inDept(f, x.departmentId))) {
      by.set(e.department ?? "", [...(by.get(e.department ?? "") ?? []), e]);
    }
    for (const [dept, xs] of by) {
      const active = xs.filter((e) => e.joiningDate <= last &&
        (e.lastWorkingDate === null || e.lastWorkingDate >= first));
      out.push({ period: ym(p), department: dept === "" ? null : dept,
        active: String(active.length),
        joiners: String(xs.filter((e) => e.joiningDate >= first &&
          e.joiningDate <= last).length),
        leavers: String(xs.filter((e) => e.lastWorkingDate !== null &&
          e.lastWorkingDate >= first && e.lastWorkingDate <= last).length) });
    }
  }
  return out;
}

function auditLog(r: LoadedRows): Cells[] {
  return r.audit.map((e) => ({ seq: String(e.seq), at: e.at,
    actorUserId: e.actorUserId, action: e.action, entityType: e.entityType,
    entityId: e.entityId }));
}

const BUILD: Record<DatasetId, DatasetDef["build"]> = {
  "payroll-register": register,
  "payroll-cost-by-department": costByDepartment,
  "payroll-variance": variance,
  "gratuity-liability": liability,
  headcount,
  "audit-log": auditLog,
};

export const DATASETS: Record<DatasetId, DatasetDef> = Object.fromEntries(
  Object.entries(BUILD).map(([id, build]) => [id,
    { info: DATASET_INFO[id as DatasetId], build }])) as
  Record<DatasetId, DatasetDef>;

export { LIABILITY_NOTE };
