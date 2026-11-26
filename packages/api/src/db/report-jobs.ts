import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "./db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { dubaiDate } from "../time/dubai";
import { nextRunOn } from "../reports/next-run";
import { exportDefinition } from "../reports/run";
import type { ScheduleRow } from "../reports/schedules";

type Outcome = "ran" | "paused" | "skipped";

async function pause(tx: Db, deps: HandlerDeps, s: ScheduleRow, c: string,
  reason: "creator-not-allowed" | "definition-archived"): Promise<Outcome> {
  await tx.query(`UPDATE report_schedules SET active = false,
    paused_reason = $3 WHERE company_id = $1 AND id = $2`, [c, s.id, reason]);
  await ownerAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: null, action: "report.schedule-paused",
    entityType: "report-schedule", entityId: s.id,
    data: { scheduleId: s.id, scheduleCause: reason } });
  return "paused";
}

/** One schedule in its own tenant transaction, as its creator. */
async function runOne(tx: Db, deps: HandlerDeps, c: string, id: string,
  today: string): Promise<Outcome> {
  const [s] = await tx.query<ScheduleRow>(`SELECT * FROM report_schedules
    WHERE company_id = $1 AND id = $2 FOR UPDATE`, [c, id]);
  if (s === undefined || !s.active || s.next_run_on > today) return "skipped";
  const [m] = await tx.query<{ role: string }>(`SELECT role FROM memberships
    WHERE company_id = $1 AND user_id = $2`, [c, s.created_by]);
  if (m?.role !== "owner" && m?.role !== "hr") {
    return pause(tx, deps, s, c, "creator-not-allowed");
  }
  const [d] = await tx.query<{ status: string }>(`SELECT status FROM
    report_definitions WHERE company_id = $1 AND id = $2`,
  [c, s.definition_id]);
  if (d?.status !== "active") {
    return pause(tx, deps, s, c, "definition-archived");
  }
  const exportId = deps.newId();
  const claimed = await tx.query(`INSERT INTO report_exports (id,
      company_id, definition_id, schedule_id, run_on, format, row_count,
      created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8)
    ON CONFLICT (schedule_id, run_on) DO NOTHING RETURNING id`,
  [exportId, c, s.definition_id, s.id, today, s.format, s.created_by,
    deps.now().toISOString()]);
  if (claimed.length === 0) return "skipped";
  await exportDefinition({ tx, deps, companyId: c, userId: s.created_by },
    s.definition_id, s.format, s.id, today, exportId);
  await tx.query(`UPDATE report_schedules SET next_run_on = $3
    WHERE company_id = $1 AND id = $2`,
  [c, s.id, nextRunOn(s.cadence, today)]);
  return "ran";
}

/**
 * `main.ts jobs`: every due schedule of every company (Ruling 15). The
 * ids come from one SECURITY DEFINER function owned by the NOLOGIN
 * BYPASSRLS role payroll_jobs; each schedule then runs in its own
 * tenant transaction as its creator, idempotent per schedule and day.
 */
export async function runDueExports(enter: Enter, deps: HandlerDeps)
  : Promise<{ ran: number; paused: number; skipped: number }> {
  const today = dubaiDate(deps.now());
  const due = await enter({ companyId: null, userId: null },
    (tx) => tx.query<{ company_id: string; schedule_id: string }>(
      "SELECT company_id, schedule_id FROM due_report_schedules($1)",
      [today]));
  const n = { ran: 0, paused: 0, skipped: 0 };
  for (const r of due) {
    const [s] = await enter({ companyId: r.company_id,
      userId: null }, (tx) => tx.query<{ created_by: string }>(
      "SELECT created_by FROM report_schedules WHERE id = $1",
      [r.schedule_id]));
    if (s === undefined) continue;
    const out = await enter({ companyId: r.company_id,
      userId: s.created_by }, (tx) => runOne(tx, deps, r.company_id,
      r.schedule_id, today));
    n[out] += 1;
  }
  return n;
}
