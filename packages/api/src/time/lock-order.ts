import type { Db } from "../db/db";

/**
 * Lock order rule (re-review M-7): a request that locks employee rows
 * takes them first, before any other row it will write, and when it
 * needs several it takes them in ascending id order. Single-employee
 * paths (clock, leave, corrections, WFH) lock that one row first.
 */
export async function lockEmployeesInOrder(tx: Db, companyId: string,
  ids: readonly string[]): Promise<void> {
  for (const id of [...new Set(ids)].sort()) {
    await tx.query("SELECT 1 FROM employees WHERE company_id = $1 AND " +
      "id = $2 FOR UPDATE", [companyId, id]);
  }
}
