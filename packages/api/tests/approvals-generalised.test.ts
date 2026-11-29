import {
  SUBJECT_REGISTRY,
  type SubjectRegistration,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import type { GrantHolders } from "../src/approvals/subjects";
import {
  addLock,
  installTestLocks,
  lockSubjects,
  openLock,
  type LockSubjects,
} from "./helpers/lock-subject";
import { addOwner, seedCompany, type Seeded, type SeedUser } from
  "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const CHAIN = "/v1/approval-chains/period-close";
const grant = (g: string) => ({ approver: { kind: "grant", grant: g },
  minTotal: "0.00" });

/**
 * Slice A0 (spec 3.11): a subject with no claimant and no amount runs
 * through the real `openRequest` and `decide`. A grant step is filled
 * from the injected resolver only, never widened to hr or owner, and
 * deciding a period close needs an MFA session.
 */
describe("approval spine: no claimant, no amount, grant steps", () => {
  let ctx: Ctx;
  let s: Seeded;
  let o2: SeedUser;
  let subj: LockSubjects;
  let holders: string[] = [];
  const resolver: GrantHolders = async (_tx, _c, g) =>
    g === "close-period" ? holders : [];
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const open = async (who: SeedUser) =>
    openLock(ctx.deps, subj, s.companyId, who.userId,
      await addLock(ctx.deps.db, s.companyId));

  beforeAll(async () => {
    subj = lockSubjects();
    ctx = await makeApp({ subjects: [subj.handler] });
    ctx.deps.grantHolders = resolver;
    await installTestLocks(ctx.deps.db);
    s = await seedCompany(ctx, "locks");
    o2 = await addOwner(ctx, s);
  });

  it("lists a chain only for a type with a handler, grant default",
    async () => {
      const r = await as(s.owner, "GET", "/v1/approval-chains");
      expect(r.status, r.text).toBe(200);
      expect(r.body.items).toEqual([{ subjectType: "period-close",
        version: 0, tiers: [grant("close-period")],
        overLimitApprover: "owner" }]);
    });

  it("a type with no handler has no chain (404), a bad shape 400",
    async () => {
      const body = { tiers: [grant("approve")], overLimitApprover: "owner",
        expectedVersion: 0 };
      for (const t of ["journal", "no-such-type"]) {
        const r = await as(s.owner, "PUT", `/v1/approval-chains/${t}`,
          body);
        expect(r.status, t).toBe(404);
      }
      const bad = await as(s.owner, "PUT", "/v1/approval-chains/Bad_Type",
        body);
      expect(bad.status).toBe(400);
    });

  it("no-amount chains: every tier is a step, each starts at 0.00",
    async () => {
      const two = { tiers: [grant("close-period"), grant("approve")],
        overLimitApprover: "owner", expectedVersion: 0 };
      const ok = await as(s.owner, "PUT", CHAIN, two);
      expect(ok.status, ok.text).toBe(200);
      const tiered = await as(s.owner, "PUT", CHAIN, { ...two,
        expectedVersion: 1, tiers: [grant("close-period"),
          { ...grant("approve"), minTotal: "10.00" }] });
      expect(tiered.status).toBe(422);
      expect(tiered.body.error.code).toBe("CHAIN_INVALID");
      expect(tiered.body.error.detail.paths).toEqual(["tiers.1.minTotal"]);
      const back = await as(s.owner, "PUT", CHAIN, { ...two,
        expectedVersion: 1, tiers: [grant("close-period")] });
      expect(back.status, back.text).toBe(200);
    });

  it("with nobody holding the grant the request is refused, not widened",
    async () => {
      holders = [];
      await expect(open(s.owner)).rejects.toMatchObject({
        code: "NO_ELIGIBLE_APPROVER" });
      // hr and the second owner exist, but a grant step never falls back.
    });

  it("opens with a null claimant and total; the maker is excluded",
    async () => {
      holders = [s.owner.userId, o2.userId];
      const v = await open(s.owner);
      expect(v.steps).toHaveLength(1);
      expect(v.steps[0]!.approver).toEqual(grant("close-period").approver);
      const [row] = await ctx.deps.db.query<{ c: string | null;
        e: string[] }>(
        `SELECT claimant_employee_id AS c, array_to_json(excluded) AS e
         FROM approval_requests WHERE id = $1`, [v.id]);
      expect(row!.c).toBeNull();
      expect(row!.e).toContain(s.owner.userId);
      const step = await ctx.deps.db.query<{ e: string }>(
        `SELECT array_to_json(eligible)::text AS e FROM approval_steps
         WHERE request_id = $1`, [v.id]);
      expect(JSON.parse(step[0]!.e)).toEqual([o2.userId]);
      // The maker holds the grant but is not eligible: not on the step.
      await as(o2, "POST", `/v1/approvals/${v.id}/reject`,
        { stepOrder: 1, note: "again later" });
    });

  it("the inbox shows a no-amount task with a null total", async () => {
    holders = [s.owner.userId, o2.userId];
    const v = await open(s.owner);
    const r = await as(o2, "GET", "/v1/approvals/inbox");
    expect(r.status, r.text).toBe(200);
    const t = r.body.items.find((x: { approvalId: string }) =>
      x.approvalId === v.id);
    expect(t.summary.total).toBeNull();
    expect(t).toMatchObject({ subjectType: "period-close", stepCount: 1 });
    await as(o2, "POST", `/v1/approvals/${v.id}/reject`,
      { stepOrder: 1, note: "again later" });
  });

  it("deciding a period close needs an MFA session", async () => {
    holders = [o2.userId];
    const v = await open(s.owner);
    const plain = await login(ctx.app, o2.email, PASSWORD);
    const denied = await call(ctx.app, plain.body.token, s.companyId,
      "POST", `/v1/approvals/${v.id}/approve`, { stepOrder: 1 });
    expect(denied.status, denied.text).toBe(403);
    expect(denied.body.error.code).toBe("MFA_REQUIRED");
    const ok = await as(o2, "POST", `/v1/approvals/${v.id}/approve`,
      { stepOrder: 1 });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.status).toBe("approved");
    expect(subj.outcomes).toContainEqual({ subjectId: v.subjectId,
      outcome: "approved" });
  });

  it("a grant step cannot be decided by an owner who lacks the grant",
    async () => {
      holders = [o2.userId];
      const v = await open(s.hr);
      const r = await as(s.owner, "POST", `/v1/approvals/${v.id}/approve`,
        { stepOrder: 1 });
      // Not on the step and cannot see the subject: not found.
      expect(r.status, r.text).toBe(404);
      await as(o2, "POST", `/v1/approvals/${v.id}/reject`,
        { stepOrder: 1, note: "again later" });
    });

  it("a grant revoked after submit loses the step, in decide and inbox",
    async () => {
      holders = [o2.userId];
      const v = await open(s.owner);
      const seen = async () => (await as(o2, "GET", "/v1/approvals/inbox"))
        .body.items.some((x: { approvalId: string }) =>
          x.approvalId === v.id);
      expect(await seen()).toBe(true);
      holders = [];
      expect(await seen()).toBe(false);
      const r = await as(o2, "POST", `/v1/approvals/${v.id}/approve`,
        { stepOrder: 1 });
      expect(r.status, r.text).toBe(403);
      expect(r.body.error.code).toBe("NOT_AN_APPROVER");
      holders = [o2.userId];
      expect(await seen()).toBe(true);
      await as(o2, "POST", `/v1/approvals/${v.id}/reject`,
        { stepOrder: 1, note: "again later" });
    });

  it("two grant steps need two different holders", async () => {
    const put = await as(s.owner, "PUT", CHAIN, { tiers: [
      grant("close-period"), grant("approve")], overLimitApprover: "owner",
    expectedVersion: 2 });
    expect(put.status, put.text).toBe(200);
    const both: GrantHolders = async () => [o2.userId];
    ctx.deps.grantHolders = both;
    await expect(open(s.owner)).rejects.toMatchObject({
      code: "NO_ELIGIBLE_APPROVER" });
    ctx.deps.grantHolders = async (_t, _c, g) =>
      g === "close-period" ? [o2.userId] : [s.hr.userId, o2.userId];
    const v = await open(s.owner);
    expect(v.steps.map((x) => x.order)).toEqual([1, 2]);
    ctx.deps.grantHolders = resolver;
  });
});

describe("a locked chain", () => {
  it("is not listed and cannot be changed (CHAIN_LOCKED)", async () => {
    const reg = SUBJECT_REGISTRY as SubjectRegistration[];
    const locked: SubjectRegistration = { type: "locked-demo",
      module: "finance", chainMode: "no-amount", needsClaimant: false,
      mfaToDecide: false, chainLocked: true,
      whoSigns: { grantSteps: ["approve"] } };
    reg.push(locked);
    try {
      const sub = lockSubjects("locked-demo");
      const c = await makeApp({ subjects: [sub.handler] });
      const s = await seedCompany(c, "locked");
      const get = await call(c.app, s.owner.token, s.companyId, "GET",
        "/v1/approval-chains");
      expect(get.body.items).toEqual([]);
      const put = await call(c.app, s.owner.token, s.companyId, "PUT",
        "/v1/approval-chains/locked-demo", { tiers: [grant("approve")],
          overLimitApprover: "owner", expectedVersion: 0 });
      expect(put.status, put.text).toBe(409);
      expect(put.body.error.code).toBe("CHAIN_LOCKED");
    } finally {
      reg.splice(reg.indexOf(locked), 1);
    }
  });
});
