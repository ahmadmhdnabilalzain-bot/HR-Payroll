import type { Db } from "./db";
import { withTenant } from "./tenant";

/**
 * Every company id, for the jobs that visit each company in turn. Read
 * through `list_company_ids()` as the runtime role, so no login that
 * bypasses row-level security (and no ALTER TABLE) is needed.
 */
export async function listCompanyIds(db: Db): Promise<string[]> {
  return withTenant(db, { companyId: null, userId: null }, async (tx) =>
    (await tx.query<{ id: string }>(
      "SELECT list_company_ids() AS id")).map((r) => r.id));
}
