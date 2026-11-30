import { registrationFor } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { fullBody, giveApprove, PKG } from "./helpers/requisition-fixtures";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { addMember } from "./helpers/seed-hr";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let hr2: SeedUser;
let hr3: SeedUser;

const by = (u: SeedUser, method: string, path: string, body?: unknown) =>
  call(ctx.app, u.token, s.companyId, method, path, body);
const raise = (body: unknown) => by(s.manager, "POST", "/v1/requisitions",
  body);
const sign = (u: SeedUser, id: string, approve = true) => by(u, "POST",
  `/v1/requisitions/${id}/decision`, { approve });
const audits = async (action: string) => JSON.stringify(await withTenant(
  ctx.deps.db, { companyId: s.companyId, userId: null }, (tx) =>
    tx.query("SELECT data FROM audit_events WHERE action = $1", [action])));

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "reqx");
  hr2 = await addMember(ctx, s, "hr2.reqx@example.com", "hr");
  hr3 = await addMember(ctx, s, "hr3.reqx@example.com", "hr");
});

describe("requisition extras", () => {
  it("req_extras_round_trip_and_pay_visibility", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions",
      fullBody("hr-gm"));
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ package: PKG, yearsMin: 3,
      nationality: "any", chain: "hr-gm", waitingFor: "hr", signs: [],
      mustHave: ["Degree"], urgency: "high", startDate: "2026-05-01" });
    const mine = await by(s.hr, "GET", `/v1/requisitions/${r.body.id}`);
    expect(mine.body.package).toEqual(PKG);
    const hm = await by(s.hr, "POST", "/v1/requisitions", fullBody(
      "hr-gm", { hiringManagerUserId: s.manager.userId }));
    const seen = await by(s.manager, "GET",
      `/v1/requisitions/${hm.body.id}`);
    expect(seen.status).toBe(200);
    expect(seen.body.package).toBeNull();
    expect(seen.body.yearsMin).toBe(3);
  });

  it("req_extras_manager_cannot_set_package", async () => {
    const r = await raise(fullBody("hr-gm"));
    expect(r.status).toBe(403);
    const ok = await raise({ title: "Driver", headcount: 1, yearsMin: 2 });
    expect(ok.status, ok.text).toBe(201);
    expect(ok.body).toMatchObject({ package: null, chain: "hr-only",
      nationality: null, mustHave: [], signs: [], waitingFor: "hr" });
  });

  it("req_extras_validation", async () => {
    const bad = (extra: Record<string, unknown>) =>
      by(s.hr, "POST", "/v1/requisitions", fullBody("hr-gm", extra));
    const cases: Record<string, unknown>[] = [
      { package: { ...PKG, basic: "0.00" } },
      { package: { ...PKG, housing: "-1.00" } },
      { package: { basic: "1.00" } },
      { yearsMin: 41 }, { yearsMin: -1 }, { yearsMin: 1.5 },
      { nationality: "XX" }, { chain: "gm-only" },
      { reasonNote: "x".repeat(301) },
      { reasonKind: "replacement" },
      { urgency: "now" }, { startDate: "01/05/2026" },
      { mustHave: Array(21).fill("x") }, { grade: 0 },
    ];
    for (const c of cases) {
      const r = await bad(c);
      expect(r.status, JSON.stringify(c)).toBe(400);
    }
    const rep = await bad({ reasonKind: "replacement",
      replacesName: "A. Leaver" });
    expect(rep.status, rep.text).toBe(201);
    expect(rep.body.replacesName).toBe("A. Leaver");
  });

  it("req_chain_one_step_hr_alone", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions",
      fullBody("hr-only"));
    expect(r.body.waitingFor).toBe("hr");
    const d = await sign(hr2, r.body.id);
    expect(d.status, d.text).toBe(200);
    expect(d.body).toMatchObject({ status: "open", waitingFor: null });
    expect(d.body.signs.map((x: { seat: string }) => x.seat))
      .toEqual(["hr"]);
  });

  it("req_chain_hr_then_gm_in_order_by_seat", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions",
      fullBody("hr-gm"));
    const id = r.body.id;
    const first = await sign(hr2, id);
    expect(first.body).toMatchObject({ status: "pending-approval",
      waitingFor: "gm" });
    const wrong = await sign(hr3, id);
    expect(wrong.status).toBe(403);
    expect(wrong.body.error.code).toBe("FORBIDDEN");
    const done = await sign(s.owner, id);
    expect(done.body).toMatchObject({ status: "open", waitingFor: null,
      decidedBy: s.owner.userId });
    expect(done.body.signs).toHaveLength(2);
    const again = await sign(s.owner, id);
    expect(again.body.error.code).toBe("APPROVAL_NOT_PENDING");
    expect(await audits("requisition.signed")).toContain("hr");
  });

  it("req_chain_finance_step_needs_the_grant", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions",
      fullBody("hr-finance-gm"));
    const id = r.body.id;
    await sign(hr2, id);
    const noGrant = await sign(hr3, id);
    expect(noGrant.status).toBe(403);
    await giveApprove(ctx.deps.db, s, hr3.userId, "0001");
    const fin = await sign(hr3, id);
    expect(fin.status, fin.text).toBe(200);
    expect(fin.body.waitingFor).toBe("gm");
    const gm = await sign(s.owner, id);
    expect(gm.body.status).toBe("open");
    expect(gm.body.signs.map((x: { seat: string }) => x.seat))
      .toEqual(["hr", "finance", "gm"]);
  });

  it("req_chain_same_person_cannot_take_two_steps", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions", fullBody(
      "hr-gm", { hiringManagerUserId: s.manager.userId }));
    const id = r.body.id;
    const a = await sign(s.owner, id);
    expect(a.status, a.text).toBe(200);
    const b = await sign(s.owner, id);
    expect(b.status).toBe(403);
    expect(b.body.error.code).toBe("SOD_VIOLATION");
  });

  it("req_chain_decline_at_any_step_ends_it", async () => {
    const r = await by(s.hr, "POST", "/v1/requisitions",
      fullBody("hr-gm"));
    await sign(hr2, r.body.id);
    const d = await sign(s.owner, r.body.id, false);
    expect(d.body).toMatchObject({ status: "rejected",
      waitingFor: null });
    expect(await audits("requisition.rejected")).toContain("gm");
  });

  it("req_extras_audit_names_fields_not_amounts", async () => {
    await by(s.hr, "POST", "/v1/requisitions", fullBody("hr-gm"));
    const a = await audits("requisition.created");
    expect(a).toContain("package");
    expect(a).not.toContain("6000");
    expect(a).not.toContain("Keep the books");
  });

  it("req_spine_registration", () => {
    expect(registrationFor("requisition")).toMatchObject({
      module: "hiring", chainMode: "no-amount", needsClaimant: false,
      chainLocked: true, whoSigns: { browserRow: "requisition" } });
  });
});
