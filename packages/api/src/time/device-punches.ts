import type { DevicePunch, DevicePunchInput } from "@payroll/contract";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/** A device_punches row as the database returns it. */
export interface DevicePunchRow {
  id: string;
  device_code: string;
  badge: string;
  at: string | Date;
  direction: "in" | "out" | null;
  status: DevicePunch["status"];
  employee_id: string | null;
  decline_reason: string | null;
  created_at: string | Date;
  decided_at: string | Date | null;
}

const iso = (v: string | Date): string => new Date(v).toISOString();

export const toDevicePunch = (r: DevicePunchRow): DevicePunch => ({
  id: r.id, deviceCode: r.device_code, badge: r.badge, at: iso(r.at),
  direction: r.direction, status: r.status, employeeId: r.employee_id,
  declineReason: r.decline_reason, createdAt: iso(r.created_at),
  decidedAt: r.decided_at === null ? null : iso(r.decided_at) });

/** The duplicate key's badge: leading zeros aside ("0017" is "17"). */
export const badgeKey = (b: string): string => b.replace(/^0+(?=.)/, "");

export interface NewPunch {
  id: string;
  companyId: string;
  userId: string;
  now: string;
  p: DevicePunchInput;
}

/** Inserts one punch; null when the same device, badge and time is
 * already kept (the unique key decides, so parallel imports agree). */
export async function insertPunch(tx: Db, n: NewPunch)
  : Promise<DevicePunchRow | null> {
  const [r] = await tx.query<DevicePunchRow>(
    `INSERT INTO device_punches (id, company_id, device_code, badge,
       badge_key, at, direction, status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'awaiting-match', $8, $9)
     ON CONFLICT (company_id, device_code, badge_key, at) DO NOTHING
     RETURNING *`,
    [n.id, n.companyId, n.p.deviceCode, n.p.badge, badgeKey(n.p.badge),
      n.p.at, n.p.direction, n.userId, n.now]);
  return r ?? null;
}

/** One punch, locked, still awaiting a match; else 404 or 409. */
export async function awaitingPunch(tx: Db, companyId: string, id: string)
  : Promise<DevicePunchRow> {
  const [r] = await tx.query<DevicePunchRow>(
    `SELECT * FROM device_punches WHERE company_id = $1 AND id = $2
     FOR UPDATE`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  if (r.status !== "awaiting-match") {
    throw new ApiError("DEVICE_PUNCH_NOT_AWAITING");
  }
  return r;
}

/** The person must be on this company's file. */
export async function assertEmployee(tx: Db, companyId: string,
  employeeId: string): Promise<void> {
  const rows = await tx.query(
    "SELECT 1 FROM employees WHERE company_id = $1 AND id = $2",
    [companyId, employeeId]);
  if (rows.length === 0) {
    throw new ApiError("VALIDATION_FAILED", "no such employee",
      { fields: ["body.employeeId"] });
  }
}
