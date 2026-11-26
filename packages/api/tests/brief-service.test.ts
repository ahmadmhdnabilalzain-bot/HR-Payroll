import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { ackAndApprove, seedTwoMonths } from "./helpers/seed-owner";
import { call, makeApp } from "./helpers/test-app";

describe("owner brief", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let feb: string;
  let mar: string;
  const brief = (token: string) => call(ctx.app, token, s.companyId,
    "GET", "/v1/owner/brief");

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "brief");
    ({ febRunId: feb, marRunId: mar } = await seedTwoMonths(ctx, s));
  });

  it("names the draft run and its open checks", async () => {
    const r = await brief(s.owner.token);
    expect(r.status, r.text).toBe(200);
    const d = r.body.decisions;
    const approve = d.find((x: any) => x.kind === "pay-run-approval");
    expect(approve.severity).toBe("this-week");
    expect(approve.link).toEqual({ routeId: "getPayRun",
      params: { id: mar } });
    const gate = await call(ctx.app, s.hr.token, s.companyId, "GET",
      `/v1/pay-runs/${mar}/gate`);
    const open = gate.body.findings.filter((f: any) =>
      f.severity === "error" || (f.severity === "review" &&
        f.acknowledged === null)).length;
    expect(d.find((x: any) => x.kind === "gate-review").count).toBe(open);
    expect(r.body.payroll.delta).toBeNull();
    const hr = await brief(s.hr.token);
    expect(hr.body.decisions.some((x: any) =>
      x.kind === "pay-run-approval")).toBe(false);
  });

  it("payroll delta after March is approved; exposure as the score",
    async () => {
      await ackAndApprove(ctx.app, s.owner, s.companyId, mar);
      const runs = await call(ctx.app, s.hr.token, s.companyId, "GET",
        "/v1/pay-runs");
      const gross = (id: string) => Math.round(Number(runs.body.items
        .find((x: any) => x.id === id).gross) * 100);
      const r = await brief(s.owner.token);
      const want = (gross(mar) - gross(feb)) / 100;
      expect(r.body.payroll.delta).toBe(want.toFixed(2));
      const score = await call(ctx.app, s.owner.token, s.companyId, "GET",
        "/v1/compliance/score");
      expect(r.body.compliance.exposure).toEqual(score.body.exposure);
      expect(r.body.gratuityLiability.computedCount).toBe(4);
    });

  it("manager and employee get 403", async () => {
    for (const u of [s.manager, s.employee]) {
      expect((await brief(u.token)).status).toBe(403);
    }
  });
});
