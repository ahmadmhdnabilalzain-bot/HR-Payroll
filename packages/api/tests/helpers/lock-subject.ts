import type { SubjectType } from "@payroll/contract";
import { openRequest } from "../../src/approvals/requests";
import type { SubjectHandler } from "../../src/approvals/subjects";
import type { Db } from "../../src/db/db";
import { withTenant } from "../../src/db/tenant";
import type { AppDeps } from "../../src/deps";
import type { ReqCtx } from "../../src/http/context";

/**
 * A subject with no claimant and no amount, for the spine: a tenant
 * table `test_locks` (RLS forced) and a handler for a registered
 * finance type. The real finance handlers arrive with slice A1a.
 */
export async function installTestLocks(admin: Db): Promise<void> {
  await admin.exec(`
    CREATE TABLE test_locks (
      id uuid PRIMARY KEY,
      company_id uuid NOT NULL REFERENCES companies (id),
      status text NOT NULL DEFAULT 'open');
    ALTER TABLE test_locks ENABLE ROW LEVEL SECURITY;
    ALTER TABLE test_locks FORCE ROW LEVEL SECURITY;
    CREATE POLICY test_locks_tenant ON test_locks
      USING (company_id = app_company_id())
      WITH CHECK (company_id = app_company_id());
    GRANT SELECT, INSERT, UPDATE ON test_locks TO payroll_app;`);
}

export interface LockSubjects {
  handler: SubjectHandler;
  outcomes: { subjectId: string; outcome: string }[];
}

export function lockSubjects(type: SubjectType = "period-close")
  : LockSubjects {
  const outcomes: LockSubjects["outcomes"] = [];
  const handler: SubjectHandler = {
    type,
    async facts() {
      return { claimantEmployeeId: null, claimantUserId: null,
        claimantUserIds: [], makerUserIds: [], lineManagerUserId: null,
        total: null, overLimit: false,
        summary: { employeeName: "Finance", title: "Close March",
          total: null, flagCodes: [] } };
    },
    async canView() {
      return false;
    },
    async onClosed(ctx, id, outcome) {
      await ctx.tx.query(
        "UPDATE test_locks SET status = $3 WHERE company_id = $1 " +
        "AND id = $2", [ctx.tenant!.companyId, id, outcome]);
      outcomes.push({ subjectId: id, outcome });
    },
  };
  return { handler, outcomes };
}

let n = 0;

export async function addLock(db: Db, companyId: string): Promise<string> {
  const id = `00000000-0000-4000-9100-${(++n).toString(16)
    .padStart(12, "0")}`;
  await db.query("INSERT INTO test_locks (id, company_id) VALUES ($1, $2)",
    [id, companyId]);
  return id;
}

/** Opens a request for `subjectId` as `userId` (the maker). */
export function openLock(deps: AppDeps, s: LockSubjects, companyId: string,
  userId: string, subjectId: string) {
  return withTenant(deps.db, { companyId, userId }, async (tx) => {
    const [m] = await tx.query<{ role: "owner" }>(
      "SELECT role FROM memberships WHERE company_id = $1 AND user_id = $2",
      [companyId, userId]);
    const ctx = { tx, deps, user: { id: userId },
      tenant: { companyId, role: m!.role, employeeId: null } };
    return openRequest(ctx as unknown as ReqCtx,
      new Map([[s.handler.type, s.handler]]), s.handler.type, subjectId,
      userId);
  });
}
