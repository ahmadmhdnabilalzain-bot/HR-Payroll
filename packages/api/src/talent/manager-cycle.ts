import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/**
 * 422 MANAGER_CYCLE when `managerId` is the employee or the employee
 * is on the manager chain above `managerId` (bounded at 1000 steps).
 * Plan 3's `updateEmployee` calls this through `checkManager`.
 */
export async function assertNoManagerCycle(tx: Db, companyId: string,
  employeeId: string, managerId: string | null): Promise<void> {
  if (managerId === null) return;
  if (managerId === employeeId) throw new ApiError("MANAGER_CYCLE");
  const chain = await tx.query<{ id: string }>(
    `WITH RECURSIVE up(id, manager_id, depth) AS (
       SELECT id, manager_id, 0 FROM employees
       WHERE company_id = $1 AND id = $2
       UNION ALL
       SELECT e.id, e.manager_id, up.depth + 1 FROM employees e
       JOIN up ON e.id = up.manager_id AND e.company_id = $1
       WHERE up.depth < 1000)
     SELECT id FROM up WHERE id = $3`, [companyId, managerId, employeeId]);
  if (chain.length > 0) throw new ApiError("MANAGER_CYCLE");
}
