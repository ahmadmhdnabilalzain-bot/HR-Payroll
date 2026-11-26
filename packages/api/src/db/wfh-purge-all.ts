import type { HandlerDeps } from "../deps";
import { purgeExpiredWfh } from "../wfh/retention";
import type { Db } from "./db";
import { withTenant } from "./tenant";

const ROLLBACK = new Error("read only: roll back");

/**
 * Every company id, read on the owner (migration) connection. The
 * owner has no BYPASSRLS and RLS is forced on `companies`, so a plain
 * SELECT sees nothing (review N3). The owner owns the table, so it may
 * lift FORCE inside its own transaction; the change is never
 * committed (other sessions never see it) and only ids are read.
 *
 * Interim (re-review I-1): the ALTER needs an ACCESS EXCLUSIVE lock,
 * so it waits at most 2 s. Behind a long reader (a dump) it fails
 * loudly instead of queueing every tenant request behind it; the next
 * run tries again. The cross-tenant job mechanism is to be replaced.
 */
export async function allCompanyIds(ownerDb: Db): Promise<string[]> {
  let ids: string[] = [];
  try {
    await ownerDb.transaction(async (tx) => {
      await tx.query("SET LOCAL lock_timeout = '2s'");
      await tx.query("ALTER TABLE companies NO FORCE ROW LEVEL SECURITY");
      ids = (await tx.query<{ id: string }>(
        "SELECT id FROM companies ORDER BY id")).map((r) => r.id);
      throw ROLLBACK;
    });
  } catch (e) {
    if (e !== ROLLBACK) throw e;
  }
  return ids;
}

export interface PurgeSummary { companies: number; failed: string[] }

/**
 * `main.ts purge-wfh` (no scheduler): lists company ids as the owner,
 * then purges each company in its own tenant transaction on the app
 * connection, so no purge can reach another company's rows. One
 * company's failure is caught and listed; the others still run.
 */
export async function purgeAllCompanies(ownerDb: Db, appDb: Db,
  deps: Pick<HandlerDeps, "now">): Promise<PurgeSummary> {
  const ids = await allCompanyIds(ownerDb);
  const failed: string[] = [];
  for (const id of ids) {
    try {
      await withTenant(appDb, { companyId: id, userId: null }, (tx) =>
        purgeExpiredWfh(tx, deps.now(), id, null));
    } catch {
      failed.push(id);
    }
  }
  return { companies: ids.length, failed };
}
