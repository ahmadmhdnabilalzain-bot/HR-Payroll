import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { minutesBetween } from "../attendance/attendance";
import { closePauses } from "../wfh/pause";
import { dubaiDate } from "./dubai";
import { assertInEmployment } from "./employment";
import { assertUnlocked } from "./locks";
import type { DevicePunchRow } from "./device-punches";

export interface DeviceAttendance {
  attendanceId: string;
  action: "opened" | "closed" | "marked";
}

interface Who {
  companyId: string;
  employeeId: string;
  actorId: string;
  now: string;
  newId: () => string;
}

/**
 * Writes the one attendance row for a confirmed match (source
 * 'device'; employee_id = owner, created_by = confirming actor).
 * 'in' (or no direction) opens a record; 'out' closes the person's open
 * record, or, with none open, keeps a zero-minute row. Refuses a punch
 * outside the person's employment, and a day under a submitted or
 * approved timesheet. Idempotent per punch.
 */
export async function writeDeviceAttendance(tx: Db, p: DevicePunchRow,
  w: Who): Promise<DeviceAttendance> {
  const at = new Date(p.at).toISOString();
  const date = dubaiDate(new Date(at));
  await assertInEmployment(tx, w.companyId, w.employeeId, at);
  await assertUnlocked(tx, w.companyId, w.employeeId, [date]);
  const [kept] = await tx.query<{ id: string }>(
    "SELECT id FROM attendance WHERE device_punch_id = $1", [p.id]);
  if (kept !== undefined) {
    return { attendanceId: kept.id, action: "marked" };
  }
  const [open] = await tx.query<{ id: string; clock_in: string }>(
    `SELECT id, clock_in FROM attendance WHERE company_id = $1
     AND employee_id = $2 AND clock_out IS NULL FOR UPDATE`,
    [w.companyId, w.employeeId]);
  if (p.direction === "out" && open !== undefined) {
    if (Date.parse(at) < Date.parse(open.clock_in)) {
      throw new ApiError("VALIDATION_FAILED", "punch before clock-in");
    }
    await tx.query(
      `UPDATE attendance SET clock_out = $3, minutes = $4
       WHERE company_id = $1 AND id = $2`,
      [w.companyId, open.id, at, minutesBetween(open.clock_in, at)]);
    await closePauses(tx, w.companyId, open.id, at);
    return { attendanceId: open.id, action: "closed" };
  }
  if (p.direction !== "out" && open !== undefined) {
    throw new ApiError("ALREADY_CLOCKED_IN");
  }
  const out = p.direction === "out";
  const id = w.newId();
  await tx.query(
    `INSERT INTO attendance (id, company_id, employee_id, date, clock_in,
       clock_out, minutes, source, created_at, created_by, device_punch_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'device', $8, $9, $10)`,
    [id, w.companyId, w.employeeId, date, at, out ? at : null,
      out ? 0 : null, w.now, w.actorId, p.id]);
  return { attendanceId: id, action: out ? "marked" : "opened" };
}
