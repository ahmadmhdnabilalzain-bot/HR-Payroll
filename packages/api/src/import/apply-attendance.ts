import type { ReqCtx } from "../http/context";
import { assistAudit } from "../assist/audit";
import { assertUnlocked } from "../time/locks";

/** One imported attendance day (Dubai local times, `HH:MM`). */
export interface ImportedDay {
  batchId: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut: string;
  note: string | null;
}

const DAY_MS = 86400000;
/** Dubai is UTC+4 all year (no daylight saving). */
const DUBAI_OFFSET_MS = 4 * 3600000;

/** Local `date` + `HH:MM` in Dubai to a UTC instant (ms). */
export function dubaiToUtc(date: string, hm: string): number {
  return Date.parse(`${date}T${hm}:00.000Z`) - DUBAI_OFFSET_MS;
}

/** The UTC clock-in and clock-out; clock out at or before in is next day. */
export function importedTimes(d: Pick<ImportedDay, "date" | "clockIn" |
  "clockOut">): { clockIn: string; clockOut: string; minutes: number } {
  const start = dubaiToUtc(d.date, d.clockIn);
  let end = dubaiToUtc(d.date, d.clockOut);
  if (end <= start) end += DAY_MS;
  return { clockIn: new Date(start).toISOString(),
    clockOut: new Date(end).toISOString(),
    minutes: Math.floor((end - start) / 60000) };
}

/**
 * Inserts one closed attendance record (source `hr`), tagged with the
 * batch. A day inside a locked timesheet refuses (TIMESHEET_LOCKED).
 */
export async function insertImportedAttendance(ctx: ReqCtx,
  d: ImportedDay): Promise<string> {
  const c = ctx.tenant!.companyId;
  await assertUnlocked(ctx.tx, c, d.employeeId, [d.date]);
  const t = importedTimes(d);
  const id = ctx.deps.newId();
  const note = `Imported (batch ${d.batchId})` +
    (d.note === null ? "" : ` ${d.note.slice(0, 400)}`);
  await ctx.tx.query(
    `INSERT INTO attendance (id, company_id, employee_id, date, clock_in,
       clock_out, minutes, source, note, created_at, import_batch_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'hr', $8, $9, $10)`,
    [id, c, d.employeeId, d.date, t.clockIn, t.clockOut, t.minutes, note,
      ctx.deps.now().toISOString(), d.batchId]);
  await assistAudit(ctx.tx, { companyId: c,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id,
    action: "attendance.imported", entityType: "attendance", entityId: id,
    data: { recordId: id, batchId: d.batchId } });
  return id;
}
