import { withTenant } from "../../src/db/tenant";
import { scrubReport } from "@payroll/monitor";
import { join, mfaToken, type Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/**
 * The IT seat: invited as a manager (an invite names one of the four
 * product roles), then given the `it` role name the tenant's grants
 * allow (migration 2007), as the provisioning step would.
 */
export async function itSeat(ctx: Ctx, hit: Hitter, owner: string,
  c: string, email = "it@example.com"): Promise<string> {
  const j = await join(hit, owner, c, email, "manager");
  // Through the tenant seat: the real-PostgreSQL runtime role sees no
  // table outside it.
  await withTenant(ctx.deps.db, { companyId: c, userId: null }, (tx) =>
    tx.query("UPDATE memberships SET role = 'it' WHERE company_id = $1 " +
      "AND user_id = $2", [c, j.body.user.id]));
  return mfaToken(ctx, hit, j.body.token, email);
}

/** A clean report, as the web client builds it. */
export function cleanReport(message = "Cannot read properties of " +
  "undefined (reading 'lines')", at = "2026-03-01T08:00:00.000Z") {
  const r = scrubReport({ kind: "TypeError", message,
    route: "/people/emp-001", release: "a1b2c3d", tenant: "conf",
    userId: "user-1", seat: "employee", at });
  if (r === null) throw new Error("the sample report was dropped");
  return r;
}

/** One successful call to each monitoring route, and one refusal. */
export async function monitorFlow(ctx: Ctx, hit: Hitter,
  o: { owner: string; c: string }): Promise<void> {
  const it = await itSeat(ctx, hit, o.owner, o.c);
  const r = cleanReport();
  // The flow's employee has left by now (the exit flow): the owner
  // reports, as any signed-in member may.
  const sent = await hit("reportError", o.owner, o.c, {}, r);
  await hit("reportError", o.owner, o.c, {}, { ...r,
    message: "Cannot pay fatima@bank.example" });
  await hit("listErrorGroups", it, o.c);
  await hit("getErrorGroup", it, o.c, { fingerprint: sent.body.fingerprint });
  await hit("getAlertRules", it, o.c);
  await hit("putAlertRules", it, o.c, {}, { expectedVersion: 0,
    rules: [{ id: "burst", name: "Three in ten minutes",
      kind: "threshold", count: 3, minutes: 10,
      notify: { kind: "role", id: "it" }, enabled: true }] });
  await hit("getUptime", it, o.c);
}
