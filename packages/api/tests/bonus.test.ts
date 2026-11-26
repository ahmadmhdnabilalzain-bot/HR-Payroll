import {
  BONUS_NOTE,
  PayRunEntry,
  TALENT_ROUTES,
} from "@payroll/contract";
import * as bonusContract from "../../contract/src/bonus";
import { beforeAll, describe, expect, it } from "vitest";
import {
  addOwner,
  postRun,
  SENTINELS,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { addMember } from "./helpers/seed-hr";
import {
  closeSeeded,
  FIVE_LEVELS,
  must,
  openCycle,
  SEED_PLAN,
  talentHit,
} from "./helpers/seed-talent";
import { call, enrolOnly, makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let scaleId = "";
let owner2: SeedUser;
let main = { cycleId: "", appraisals: new Map<string, string>() };
let gen: any;

const planPath = (c: string) => `/v1/appraisal-cycles/${c}/bonus-plan`;
const genPath = (c: string) => `/v1/appraisal-cycles/${c}/bonus-proposals`;

async function closedCycle() {
  const c = await openCycle(ctx, s, scaleId, { peerReview:
    { enabled: false, maxPeers: 1 } });
  await closeSeeded(ctx, s, c.cycleId, c.appraisals);
  return c;
}

const mine = (g: any, emp: string) => g.created.find(
  (p: { employee: { employeeId: string } }) => p.employee.employeeId === emp);

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "bonus");
  hit = talentHit(ctx, s);
  scaleId = (await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five", levels: FIVE_LEVELS }), 201)).id;
  owner2 = await addOwner(ctx, s);
  main = await closedCycle();
});

describe("bonus proposals", () => {
  it("bonus_plan_must_cover_scale", async () => {
    const r = await hit(s.owner, "PUT", planPath(main.cycleId), {
      ...SEED_PLAN, bpsByRating: SEED_PLAN.bpsByRating.filter((x) =>
        x.rating !== 2) });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("BONUS_PLAN_INVALID");
    expect(r.body.error.detail.missing).toEqual(["2"]);
    const hr = await hit(s.hr, "PUT", planPath(main.cycleId), SEED_PLAN);
    expect(hr.status).toBe(403);
  });

  it("bonus_generate_needs_closed_cycle", async () => {
    const open = await openCycle(ctx, s, scaleId);
    const r = await hit(s.hr, "POST", genPath(open.cycleId));
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("CYCLE_NOT_CLOSED");
    const none = await hit(s.hr, "POST", genPath(main.cycleId));
    expect(none.body.error.code).toBe("BONUS_PLAN_MISSING");
  });

  it("bonus_generate_amounts", async () => {
    await must(hit(s.owner, "PUT", planPath(main.cycleId), SEED_PLAN), 200);
    gen = await must(hit(s.hr, "POST", genPath(main.cycleId)), 200);
    const own = mine(gen, s.emp.report);
    expect(own).toMatchObject({ rating: 4, kind: "plan", status: "proposed",
      amount: SENTINELS.report.salary, note: BONUS_NOTE });
    expect(mine(gen, s.emp.report2).amount).toBe("3888.89");
    expect(mine(gen, s.emp.manager).amount).toBe("555.56");
    const again = await must(hit(s.hr, "POST", genPath(main.cycleId)), 200);
    expect(again.created).toEqual([]);
    expect([...again.existing].sort()).toEqual(gen.created
      .map((p: { id: string }) => p.id).sort());
    const locked = await hit(s.owner, "PUT", planPath(main.cycleId),
      SEED_PLAN);
    expect(locked.status).toBe(409);
    expect(locked.body.error.code).toBe("BONUS_PLAN_LOCKED");
  });

  it("bonus_generate_concurrent_once", async () => {
    const c = await closedCycle();
    await must(hit(s.owner, "PUT", planPath(c.cycleId), SEED_PLAN), 200);
    await Promise.all([hit(s.hr, "POST", genPath(c.cycleId)),
      hit(s.hr, "POST", genPath(c.cycleId))]);
    const [n] = await ctx.deps.db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM bonus_proposals WHERE cycle_id = $1",
      [c.cycleId]);
    expect(n!.n).toBe(c.appraisals.size);
  });

  it("bonus_generate_skips_leaver", async () => {
    const c = await closedCycle();
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.outsider}`,
      { lastWorkingDate: "2026-03-15" }), 200);
    await must(hit(s.owner, "PUT", planPath(c.cycleId), SEED_PLAN), 200);
    const g = await must(hit(s.hr, "POST", genPath(c.cycleId)), 200);
    expect(g.skipped).toEqual([{ employeeId: s.emp.outsider,
      reason: "employee-left" }]);
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.outsider}`,
      { lastWorkingDate: null }), 200);
  });

  it("bonus_approve_sod_and_mfa", async () => {
    const c = await closedCycle();
    await must(hit(s.owner, "PUT", planPath(c.cycleId), SEED_PLAN), 200);
    const g = await must(hit(s.owner, "POST", genPath(c.cycleId)), 200);
    const id = mine(g, s.emp.report).id;
    const approve = (u: SeedUser) => hit(u, "POST",
      `/v1/bonus-proposals/${id}/approve`);
    expect((await approve(s.owner)).body.error.code).toBe("SOD_VIOLATION");
    const plain = await addMember(ctx, s, "o3.bonus@example.com", "owner");
    // Enrolled, but this session was not signed in with a code.
    await enrolOnly(ctx.app, ctx.clock, plain.token);
    expect((await approve(plain)).body.error.code).toBe("MFA_REQUIRED");
    expect((await approve(s.hr)).body.error.code).toBe("FORBIDDEN");
    const ok = await approve(owner2);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ status: "approved",
      approvedBy: owner2.userId });
  });

  it("bonus_edit_after_approve_409", async () => {
    const id = mine(gen, s.emp.report).id;
    await must(hit(s.owner, "POST", `/v1/bonus-proposals/${id}/approve`),
      200);
    const r = await hit(s.hr, "PATCH", `/v1/bonus-proposals/${id}`,
      { amount: "1.00", reason: "Late" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("PROPOSAL_NOT_PROPOSED");
  });

  it("bonus_pay_input_parses", async () => {
    const r = await hit(s.hr, "GET", "/v1/bonus-pay-inputs?year=2026&month=4");
    expect(r.status, r.text).toBe(200);
    const ids = r.body.items.map((x: { proposalId: string }) => x.proposalId);
    expect(ids).toContain(mine(gen, s.emp.report).id);
    for (const x of r.body.items) {
      expect(PayRunEntry.safeParse(x.entry).success).toBe(true);
      expect(x.entry.oneOffs[0].sifBucket).toBe("otherAllowances");
    }
  });

  it("bonus_never_auto_pays", async () => {
    const p = mine(gen, s.emp.report);
    const april = { period: { year: 2026, month: 4 }, entries: [] };
    const bare = await postRun(ctx, s.hr, s, "bonus-a", april);
    expect(bare.status, bare.text).toBe(201);
    expect(JSON.stringify(await call(ctx.app, s.hr.token, s.companyId,
      "GET", `/v1/pay-runs/${bare.body.id}/payslips`))).not.toContain(
      p.payCode);
    const mark = (runId: string) => hit(s.hr, "POST",
      `/v1/bonus-proposals/${p.id}/mark-included`, { payRunId: runId });
    expect((await mark(bare.body.id)).body.error.code)
      .toBe("BONUS_NOT_IN_RUN");
    await must(hit(s.hr, "POST", `/v1/pay-runs/${bare.body.id}/void`), 200);
    const input = await must(hit(s.hr, "GET",
      "/v1/bonus-pay-inputs?year=2026&month=4"), 200);
    const entry = input.body?.items ?? input.items;
    const mineIn = entry.find((x: { proposalId: string }) =>
      x.proposalId === p.id).entry;
    const run = await postRun(ctx, s.hr, s, "bonus-b",
      { period: april.period, entries: [mineIn] });
    expect(run.status, run.text).toBe(201);
    expect((await mark(run.body.id)).body.error.code)
      .toBe("RUN_NOT_APPROVED");
    const may = await postRun(ctx, s.hr, s, "bonus-c",
      { period: { year: 2026, month: 5 }, entries: [] });
    expect((await mark(may.body.id)).body.error.code)
      .toBe("BONUS_RUN_MISMATCH");
    await must(hit(owner2, "POST", `/v1/pay-runs/${run.body.id}/approve`),
      200);
    const ok = await mark(run.body.id);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ status: "included",
      payRunId: run.body.id });
  });

  it("bonus_hidden_from_manager_and_employee", async () => {
    for (const u of [s.manager, s.employee]) {
      for (const r of TALENT_ROUTES.filter((x) => /bonus/i.test(x.id))) {
        const path = r.path.replace("{id}", main.cycleId);
        const res = await call(ctx.app, u.token, s.companyId, r.method,
          path + (r.id === "listBonusPayInputs" ? "?year=2026&month=4" : ""),
          r.method === "GET" ? undefined : {});
        expect(res.status, `${r.id}`).toBe(403);
      }
    }
  });

  it("bonus_encrypted_and_not_audited", async () => {
    const id = mine(gen, s.emp.report2).id;
    await must(hit(s.hr, "PATCH", `/v1/bonus-proposals/${id}`,
      { amount: "6666.01", reason: "Sentinel" }), 200);
    const listed = await hit(s.hr, "GET", "/v1/bonus-proposals");
    expect(listed.text).toContain("6666.01");
    const rows = await ctx.deps.db.query("SELECT * FROM bonus_proposals");
    const audit = await ctx.deps.db.query("SELECT data FROM audit_events");
    for (const t of [JSON.stringify(rows), JSON.stringify(audit)]) {
      expect(t).not.toContain("6666.01");
      expect(t).not.toContain("666601");
    }
  });

  it("bonus_note_text", () => {
    for (const v of Object.values(bonusContract)) {
      if (typeof v === "string") expect(v).not.toMatch(/compliant|guarantee/i);
    }
  });
});
