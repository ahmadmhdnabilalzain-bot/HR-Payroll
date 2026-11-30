import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

export const co = (ctx: ReqCtx): string => ctx.tenant!.companyId;

/** Does a user with the HR role hold this employee record? */
export async function employeeIsHr(tx: Db, companyId: string,
  employeeId: string): Promise<boolean> {
  const rows = await tx.query(
    `SELECT 1 FROM memberships WHERE company_id = $1 AND
     employee_id = $2 AND role = 'hr'`, [companyId, employeeId]);
  return rows.length > 0;
}

/**
 * Nobody decides their own (24ce). HR acts on every case except one
 * about themselves; the owner (General manager) acts only on a case
 * about someone who holds the HR role, and never about themselves.
 * Throws SOD_VIOLATION for the own case, FORBIDDEN for the rest.
 */
export async function assertMayAct(ctx: ReqCtx,
  employeeId: string): Promise<void> {
  const t = ctx.tenant!;
  if (t.employeeId !== null && t.employeeId === employeeId) {
    throw new ApiError("SOD_VIOLATION");
  }
  if (t.role === "hr") return;
  if (t.role === "owner" && await employeeIsHr(ctx.tx, t.companyId,
    employeeId)) return;
  throw new ApiError("FORBIDDEN");
}

/** May this viewer read a case about `employeeId` with `status`? */
export function mayRead(ctx: ReqCtx, employeeId: string,
  status: string): boolean {
  const t = ctx.tenant!;
  if (t.role === "hr" || t.role === "owner") return true;
  // A person reads their own, once booked; never a declined one.
  return t.role === "employee" && t.employeeId === employeeId &&
    status !== "declined";
}
