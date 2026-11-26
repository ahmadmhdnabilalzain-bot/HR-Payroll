import net from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { withTenant } from "../src/db/tenant";
import type { Enter } from "../src/http/context";
import { JOBS } from "../src/jobs/jobs";
import { demoChannelPorts } from "../src/demo/ports";
import { money } from "../src/demo/seed/money";
import { checkAudit, checkPayroll } from "./helpers/demo-checks";
import { seedWorld, type DemoWorld } from "./helpers/demo-world";
import { call } from "./helpers/test-app";
import { createTestDb } from "./helpers/test-db";

/** Every TCP or TLS connection goes through Socket.prototype.connect. */
const connect = vi.spyOn(net.Socket.prototype, "connect");

describe("demo seed (pglite)", () => {
  let w: DemoWorld;
  beforeAll(async () => {
    w = await seedWorld(await createTestDb());
  }, 600_000);
  afterAll(() => connect.mockRestore());

  it("creates the demo company with every login", () => {
    expect(w.seed.companyId).toBe("d0000000-0000-4000-8000-000000000101");
    expect(w.seed.logins.map((l) => l.name)).toEqual(["owner",
      "approver", "hr", "manager", "employee", "viewer"]);
    expect(w.seed.counts.employees).toBe(48);
    expect(w.seed.skipped).toEqual([]);
    const mfa = w.seed.logins.filter((l) => l.totpSecret !== null);
    expect(mfa.map((l) => l.name)).toEqual(["owner", "approver", "hr"]);
  });

  it("the October run sums, and its SIF sums to the run", async () => {
    const r = await checkPayroll(w);
    // The API has no deduction lines: its net is the engine's gross.
    const d = w.demo.payRun.totals;
    expect(r.sifTotal - d.net).toBe(d.deductions);
  });

  it("the leaver's exit and settlement match the engine", async () => {
    const t = await w.as("hr");
    const leaver = w.demo.employees.find((e) =>
      e.cases.includes("leaver"))!;
    const exits = await w.get(t, "/v1/exits");
    const x = exits.body.items[0];
    expect(x.lastWorkingDate).toBe(leaver.leavingDate);
    const s = w.demo.payRun.settlements[0]!.result;
    const full = await w.get(t, `/v1/exits/${x.id}`);
    expect(full.body.settlement.settlement.total).toBe(money(s.total));
  });

  it("the audit chain verifies", async () => {
    await checkAudit(w);
  });

  it("the viewer reads but cannot write; blocked routes are 403",
    async () => {
      const demo = createApp({ ...w.app.deps, demoMode: true });
      const v = await w.as("viewer");
      const c = w.seed.companyId;
      const list = await call(demo, v, c, "GET", "/v1/employees");
      expect(list.status).toBe(200);
      const lt = (await call(demo, v, c, "GET", "/v1/leave-types")).body
        .items[0].id;
      const body = { leaveTypeId: lt, startDate: "2026-12-07",
        endDate: "2026-12-07" };
      const write = await call(demo, v, c, "POST", "/v1/leave-requests",
        body);
      expect(write.status).toBe(403);
      const e = await w.as("employee");
      const ok = await call(demo, e, c, "POST", "/v1/leave-requests", body);
      expect(ok.status, ok.text).toBe(201);
      const mfa = await call(demo, e, null, "POST", "/v1/auth/mfa/enrol",
        { password: "demo-only-password-2026" });
      expect(mfa.status).toBe(403);
    });

  it("background jobs with demo channels open no socket", async () => {
    const { ports, outbox } = demoChannelPorts();
    const deps = { ...w.app.deps, channels: ports };
    const enter: Enter = (t, fn) => withTenant(w.app.deps.db, t, fn);
    for (const job of JOBS) await job.run(enter, deps);
    expect(outbox.refusedHttp).toEqual([]);
    expect(connect).not.toHaveBeenCalled();
  });
});
