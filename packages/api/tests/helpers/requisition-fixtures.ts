import type { Db } from "../../src/db/db";
import { call } from "./test-app";
import type { Seeded, SeedUser } from "./seed";

type App = Parameters<typeof call>[0];

export const PKG = { basic: "6000.00", housing: "2500.00",
  transport: "500.00", other: "100.00" };

/** The package a request that sets every extra carries. */
export const fullBody = (chain: string, extra: Record<string, unknown> =
  {}) => ({ title: "Accountant", headcount: 2, reasonKind: "new",
  startDate: "2026-05-01", urgency: "high", timeToFillDays: 45, grade: 6,
  jobDescription: "Keep the books.", mustHave: ["Degree"],
  niceToHave: ["ERP"], templateId: "role:accountant", package: PKG,
  yearsMin: 3, nationality: "any", reasonNote: "Growth", chain, ...extra });

export const reqCalls = (app: App, s: Seeded) => ({
  by: (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(app, u.token, s.companyId, method, path, body),
});

/** Gives a user an active finance "approve" grant (past RLS). */
export async function giveApprove(admin: Db, s: Seeded, userId: string,
  tag: string): Promise<void> {
  const at = "2026-01-01T00:00:00Z";
  const ent = `00000000-0000-4000-8000-0000000d${tag}`;
  const grant = `00000000-0000-4000-8000-0000000e${tag}`;
  const other = "00000000-0000-4000-8000-0000000f0000";
  await admin.query(
    `INSERT INTO ledger_entities (id, company_id, code, name, mode,
       fiscal_year_start_month, created_by, created_at)
     VALUES ($1, $2, $3, 'Req entity', 'sub-ledger', 1, $4, $5)`,
    [ent, s.companyId, `RQ${tag}`, other, at]);
  await admin.query(
    `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
       grant_name, expires_at, proposed_by, proposed_at)
     VALUES ($1, $2, $3, $4, 'approve', '2030-01-01T00:00:00Z', $5, $6)`,
    [grant, s.companyId, ent, userId, other, at]);
  await admin.query(
    `UPDATE finance_grants SET status = 'active', decided_by = $2,
       decided_at = $3, step_up_checked = true WHERE id = $1`,
    [grant, "00000000-0000-4000-8000-0000000f0001", at]);
}
