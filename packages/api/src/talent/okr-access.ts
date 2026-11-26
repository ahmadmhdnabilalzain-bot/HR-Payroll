import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { inScope, viewerScope } from "../people/redact";
import { co, isPayroll } from "./ctx";

/**
 * OKR visibility and edit rights. Company and department items are
 * visible to every member; employee items follow `viewerScope` of
 * their employee (else 404). Edit rights: owner, hr, the employee and
 * the employee's manager (company and department items: owner, hr).
 */
export type Managers = Map<string, string | null>;

export async function managers(ctx: ReqCtx): Promise<Managers> {
  const rows = await ctx.tx.query<{ id: string; manager_id: string | null }>(
    "SELECT id, manager_id FROM employees WHERE company_id = $1", [co(ctx)]);
  return new Map(rows.map((r) => [r.id, r.manager_id]));
}

/** The viewer may see this employee's OKR items. */
export function seesEmployee(ctx: ReqCtx, m: Managers, emp: string) {
  if (!m.has(emp)) return false;
  return inScope(viewerScope(ctx.tenant!), { id: emp,
    managerId: m.get(emp) ?? null });
}

/** owner, hr, the employee or the employee's direct manager. */
export function editsEmployee(ctx: ReqCtx, m: Managers, emp: string) {
  if (isPayroll(ctx)) return true;
  const me = ctx.tenant!.employeeId;
  return me !== null && (me === emp || m.get(emp) === me);
}

/** 404 when unseen, 403 when seen but not editable. */
export function assertEdits(ctx: ReqCtx, m: Managers, emp: string) {
  if (!seesEmployee(ctx, m, emp)) throw new ApiError("NOT_FOUND");
  if (!editsEmployee(ctx, m, emp)) throw new ApiError("FORBIDDEN");
}

export const samePeriod = (a: { year: number; quarter: number | null },
  b: { year: number; quarter: number | null }) =>
  a.year === b.year && a.quarter === b.quarter;
