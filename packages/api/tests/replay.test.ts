import { REPLAY_STATEMENT } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { SENTINELS, seedCompany, type Seeded } from "./helpers/seed";
import { seedTwoMonths } from "./helpers/seed-owner";
import { call, makeApp } from "./helpers/test-app";

describe("what-if replay of a pay run", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let feb: string;
  const replay = (token: string, change: unknown, id = feb) =>
    call(ctx.app, token, s.companyId, "POST", `/v1/pay-runs/${id}/replay`,
      { change });
  const count = () => withTenant(ctx.deps.db, { companyId: s.companyId,
    userId: null }, async (tx) => {
    const [a] = await tx.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM payslips");
    const [b] = await tx.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM pay_runs");
    return [a!.n, b!.n];
  });
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "replay");
    feb = (await seedTwoMonths(ctx, s)).febRunId;
  });

  it("replay_api_is_hypothetical", async () => {
    const before = await count();
    const r = await replay(s.owner.token, { kind: "raise", bps: 1000 });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ hypothetical: true,
      label: "HYPOTHETICAL", statement: REPLAY_STATEMENT, param: null });
    expect(r.body.totals.replayedCount).toBe(4);
    for (const row of r.body.rows) {
      expect(row.baselineMatchesPaid).toBe(true);
    }
    expect(await count()).toEqual(before);
    const rule = await replay(s.hr.token, { kind: "rule",
      packId: "ae-payroll", key: "overtimeUpliftBps", newValue: 2500 });
    expect(rule.status, rule.text).toBe(200);
    expect(rule.body.totals.delta).toBe("0.00");
    expect(rule.body.param.to.status).toBe("hypothetical");
  });

  it("replay_unknown_key_422", async () => {
    const bad = (change: unknown) => replay(s.owner.token, change);
    const a = await bad({ kind: "rule", packId: "ae-payroll", key: "nope",
      newValue: 1 });
    expect([a.status, a.body.error.code, a.body.error.detail.reason])
      .toEqual([422, "REPLAY_CHANGE_INVALID", "unknown-key"]);
    const b = await bad({ kind: "rule", packId: "ae-payroll",
      key: "overtimeUpliftBps", newValue: "x" });
    expect(b.body.error.detail.reason).toBe("type-mismatch");
    const c = await bad({ kind: "rule", packId: "ae-gpssa",
      key: "x", newValue: 1 });
    expect([c.status, c.body.error.code]).toEqual([400,
      "VALIDATION_FAILED"]);
    const d = await bad({ kind: "raise", bps: 10,
      employeeIds: ["00000000-0000-4000-8000-000000000999"] });
    expect(d.body.error.code).toBe("EMPLOYEE_NOT_IN_RUN");
  });

  it("replay_audit_has_no_amounts", async () => {
    const a = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/audit-events?limit=200");
    const ev = a.body.items.filter((e: any) => e.action === "replay.run");
    expect(ev.length).toBeGreaterThan(0);
    const text = JSON.stringify(ev.map((e: any) => e.data));
    for (const v of Object.values(SENTINELS)) {
      for (const x of [v.salary, v.fils, v.gross]) {
        expect(text).not.toContain(x);
      }
    }
  });

  it("replay_manager_forbidden", async () => {
    for (const u of [s.manager, s.employee]) {
      const r = await replay(u.token, { kind: "raise", bps: 10 });
      expect([r.status, r.body.error.code]).toEqual([403, "FORBIDDEN"]);
    }
  });
});
