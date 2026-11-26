import { COMPLIANCE_STATEMENT } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import {
  postRun,
  salaryOf,
  seedCompany,
  type Seeded,
} from "./helpers/seed";
import { ackAndApprove, setWps } from "./helpers/seed-owner";
import { call, makeApp } from "./helpers/test-app";

describe("compliance score", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  const score = async () => (await call(ctx.app, s.hr.token, s.companyId,
    "GET", "/v1/compliance/score")).body;
  const byId = (b: any, id: string) =>
    b.checks.find((c: any) => c.id === id);
  const file = (kind: string, body: unknown) => call(ctx.app, s.hr.token,
    s.companyId, "PUT", `/v1/filings/${kind}/2026/6`, body);

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-07-01T13:00:00.000Z" });
    s = await seedCompany(ctx, "comp");
    await setWps(ctx, s);
    const n = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/employees", { number: "N-1", fullName: "National",
        jobTitle: "Clerk", nationality: "AE", workerClass: "uae-national",
        joiningDate: "2020-01-01", labourPersonId: "77000000000009" });
    await call(ctx.app, s.owner.token, s.companyId, "PUT",
      `/v1/employees/${n.body.id}/salary`, salaryOf("9000.00"));
    await call(ctx.app, s.owner.token, s.companyId, "PUT",
      `/v1/employees/${n.body.id}/bank`, { routingCode: "803320101",
        iban: "AE990000000000000000009" });
    const run = await postRun(ctx, s.hr, s, "jun", { period: { year: 2026,
      month: 6 }, entries: [] });
    const ok = await ackAndApprove(ctx.app, s.owner, s.companyId,
      run.body.id);
    expect(ok.status, ok.text).toBe(200);
  });

  it("wps_fine_never_computed", async () => {
    ctx.clock.now = new Date("2026-07-01T20:30:00Z");
    const b = await score();
    expect(b.statement).toBe(COMPLIANCE_STATEMENT);
    const w = byId(b, "wps-salary-last-period");
    expect(w.status).toBe("fail");
    expect(w.exposure.status).toBe("not-assessed");
    expect(w.exposure.reason).toContain("wpsFinePerWorkerFils");
    expect(w.fixBy).toBe("2026-07-02");
  });

  it("gpssa_exposure_not_assessed_without_amount", async () => {
    await file("gpssa", { doneOn: "2026-07-18" });
    const g = byId(await score(), "gpssa-last-period");
    expect(g.status).toBe("fail");
    expect(g.exposure).toEqual({ status: "not-assessed",
      reason: "AMOUNT_DUE_NOT_ENTERED" });
  });

  it("gpssa_exposure_computed_from_entered_amount", async () => {
    await file("gpssa", { doneOn: "2026-07-18", amountDue: "10000.00" });
    const b = await score();
    const g = byId(b, "gpssa-last-period");
    expect(g.status).toBe("fail");
    expect(g.exposure.status).toBe("computed");
    expect(g.exposure.amount).toBe("30.00");
    expect(g.rule.rules[0].status).toBe("official");
    expect(b.exposure.computedTotal).toBe("30.00");
    expect(b.exposure.computedCount).toBe(1);
  });

  it("score_counts_assessed_only", async () => {
    const b = await score();
    const { passed, failed } = b.score;
    expect(b.score.percent).toBe(passed + failed === 0 ? null
      : Math.round(passed * 100 / (passed + failed)));
    expect(passed + failed + b.score.notAssessed + b.score.notApplicable)
      .toBe(b.checks.length);
    expect(byId(b, "audit-chain").status).toBe("pass");
    expect(byId(b, "sif-last-run-clean").reason).toBe("NO_SIF_FILE");
  });

  it("compliance_manager_forbidden", async () => {
    for (const u of [s.manager, s.employee]) {
      const r = await call(ctx.app, u.token, s.companyId, "GET",
        "/v1/compliance/score");
      expect(r.status).toBe(403);
    }
  });
});
