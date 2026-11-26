import type { Audience } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { inAudience } from "../library/audience";

/** Active human members inside an audience (notification targets). */
export async function audienceUsers(ctx: ReqCtx, a: Audience)
  : Promise<string[]> {
  const rows = await ctx.tx.query<{ user_id: string; role: string;
    employee_id: string | null; department_id: string | null }>(
    `SELECT m.user_id, m.role, m.employee_id, e.department_id
     FROM memberships m JOIN users u ON u.id = m.user_id
     LEFT JOIN employees e ON e.company_id = m.company_id
       AND e.id = m.employee_id
     WHERE m.company_id = $1 AND u.kind = 'human'
       AND m.revoked_at IS NULL ORDER BY m.user_id`,
    [ctx.tenant!.companyId]);
  return rows.filter((r) => inAudience(a, { employeeId: r.employee_id,
    departmentId: r.department_id, role: r.role as never }))
    .map((r) => r.user_id);
}
