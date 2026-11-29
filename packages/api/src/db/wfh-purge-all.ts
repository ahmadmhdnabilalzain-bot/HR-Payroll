import type { HandlerDeps } from "../deps";
import { listCompanyIds } from "./company-ids";
import type { Db } from "./db";
import { withTenant } from "./tenant";
import { purgeExpiredWfh } from "../wfh/retention";

/**
 * `main.ts purge-wfh` (no scheduler): lists company ids through
 * `list_company_ids()`, then moves each company's expired
 * work-from-home data to the archive in its own tenant transaction on
 * the app connection, so no run can reach another company's rows.
 * Returns the number of companies.
 */
export async function purgeAllCompanies(appDb: Db,
  deps: Pick<HandlerDeps, "now">): Promise<number> {
  const ids = await listCompanyIds(appDb);
  for (const id of ids) {
    await withTenant(appDb, { companyId: id, userId: null }, (tx) =>
      purgeExpiredWfh(tx, deps.now(), id, null));
  }
  return ids.length;
}
