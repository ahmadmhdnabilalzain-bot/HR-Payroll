import type { DatasetId, Payslip } from "@payroll/contract";
import { fils, parseAed, type Fils } from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { periodBounds } from "../leave/days";
import type { RunSnapshot } from "../payroll/compute";
import type { RunRow } from "../payroll/pay-runs";
import { payslipsOfRun } from "../payroll/payslips";
import { openSnapshot } from "../payroll/snapshot";
import type {
  AuditRow,
  LoadedRows,
  PersonRow,
  ResolvedFilters,
  SlipRow,
} from "./datasets";
import { gratuityLiability } from "./liability";

interface Emp { id: string; number: string; department_id: string | null;
  department: string | null; joining_date: string;
  last_working_date: string | null }

async function employees(tx: Db, c: string): Promise<Emp[]> {
  return tx.query<Emp>(`SELECT e.id, e.number, e.department_id,
      d.name AS department, e.joining_date, e.last_working_date
    FROM employees e LEFT JOIN departments d ON d.company_id = e.company_id
      AND d.id = e.department_id WHERE e.company_id = $1`, [c]);
}

const sum = (p: Payslip, keep: (l: Payslip["lines"][number]) => boolean)
  : Fils => fils(p.lines.filter(keep).reduce((n, l) =>
  n + parseAed(l.amount), 0n));

function slipRow(p: Payslip, run: RunRow, s: RunSnapshot,
  e: Emp | undefined): SlipRow {
  const se = s.employees.find((x) => x.employeeId === p.employeeId);
  const entry = s.entries.find((x) => x.employeeId === p.employeeId);
  const { first, last } = periodBounds(s.period);
  return { period: p.period, employeeId: p.employeeId,
    employeeNumber: e?.number ?? "", employeeName: p.employeeName,
    department: e?.department ?? null, departmentId: e?.department_id ??
      null, runKind: run.kind, status: p.status ?? "current",
    basic: sum(p, (l) => l.code === "basic" && l.kind !== "one-off"),
    allowances: sum(p, (l) => l.code !== "basic" && l.kind !== "one-off"),
    oneOffs: sum(p, (l) => l.kind === "one-off"), gross: parseAed(p.gross),
    net: parseAed(p.net), facts: { salaryVersion: se?.salaryVersion ?? 0,
      currentSalaryVersion: se?.salaryVersion ?? 0,
      joiner: (se?.joiningDate ?? first) > first,
      leaver: se?.lastWorkingDate != null && se.lastWorkingDate <= last,
      unpaidLeaveDays: se?.unpaidLeaveDays ?? 0,
      currentUnpaidLeaveDays: se?.unpaidLeaveDays ?? 0,
      recurringBasic: fils(0n), recurringTotal: fils(0n),
      overrideCodes: (entry?.componentOverrides ?? []).map((o) => o.code),
      oneOffCodes: (entry?.oneOffs ?? []).map((o) => o.code) } };
}

/** Approved runs of the periods (and the month before, for variance). */
async function slips(tx: Db, deps: HandlerDeps, c: string,
  f: ResolvedFilters, emps: Map<string, Emp>): Promise<SlipRow[]> {
  const first = f.periods[0]!;
  const before = first.year * 12 + first.month - 1;
  const lastP = f.periods.at(-1)!;
  const runs = await tx.query<RunRow>(`SELECT * FROM pay_runs
    WHERE company_id = $1 AND status = 'approved'
      AND year * 12 + month BETWEEN $2 AND $3
    ORDER BY year, month, approved_at, id`,
  [c, before, lastP.year * 12 + lastP.month]);
  const out: SlipRow[] = [];
  for (const run of runs) {
    const s = await openSnapshot(tx, deps, c, run.id, run.snapshot_enc);
    for (const p of await payslipsOfRun(tx, deps, c, run.id)) {
      out.push(slipRow(p, run, s, emps.get(p.employeeId)));
    }
  }
  return out;
}

async function audit(tx: Db, c: string, f: ResolvedFilters)
  : Promise<AuditRow[]> {
  const from = periodBounds(f.periods[0]!).first;
  const to = periodBounds(f.periods.at(-1)!).last;
  const rows = await tx.query<{ seq: bigint; at: string;
    actor_user_id: string | null; action: string; entity_type: string;
    entity_id: string | null }>(`SELECT seq, at, actor_user_id, action,
      entity_type, entity_id FROM audit_events WHERE company_id = $1
      AND at >= ($2::date - interval '4 hours')
      AND at < ($3::date + interval '20 hours') ORDER BY seq`, [c, from, to]);
  return rows.map((r) => ({ seq: Number(r.seq), at: r.at,
    actorUserId: r.actor_user_id, action: r.action,
    entityType: r.entity_type, entityId: r.entity_id }));
}

/** Only what the dataset needs is read. */
export async function loadRows(tx: Db, deps: HandlerDeps, c: string,
  dataset: DatasetId, f: ResolvedFilters): Promise<LoadedRows> {
  const emps = await employees(tx, c);
  const by = new Map(emps.map((e) => [e.id, e]));
  const people: PersonRow[] = emps.map((e) => ({ department: e.department,
    departmentId: e.department_id, joiningDate: e.joining_date,
    lastWorkingDate: e.last_working_date }));
  const payroll = dataset.startsWith("payroll-");
  return { slips: payroll ? await slips(tx, deps, c, f, by) : [],
    liability: dataset === "gratuity-liability"
      ? await gratuityLiability(tx, deps, c, f.asOf) : [],
    people, audit: dataset === "audit-log" ? await audit(tx, c, f) : [] };
}
