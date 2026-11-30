import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { startChain } from "../src/payroll/chain-store";
import {
  addOwner,
  member,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * The sign-off chain per pay group, and the approvals-inbox kind of
 * each chain step: a group chain is versioned and falls back to the
 * company chain; the run records the group; the person who signs next
 * sees the run in the inbox and signs it there through the one sign-off
 * function.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const AT = "2026-03-01T08:00:00.000Z";
const GRANT = "00000000-0000-4000-8000-0000000000f2";
const TWO = [{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];
const THREE = [{ who: "hr", mfaStepUp: false },
  { who: "finance", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];

describe("pay run chain per pay group and inbox kinds", () => {
  let ctx: Ctx;
  let s: Seeded;
  let owner2: SeedUser;
  let hr2: SeedUser;
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const code = (r: { body: { error: { code: string } } }) =>
    r.body.error.code;
  const inbox = async (u: SeedUser) =>
    (await as(u, "GET", "/v1/approvals/inbox")).body.items as
      { approvalId: string; subjectType: string; stepOrder: number;
        stepCount: number }[];
  const kinds = async (u: SeedUser) =>
    (await inbox(u)).filter((t) => t.subjectType.startsWith("pay-run-step-"));
  /** A run made without a chain, then started under a group's chain. */
  const runIn = async (group: string | null, who: SeedUser = s.hr) => {
    const r = await postRun(ctx, who, s, `grp-${n + 1}`,
      { period: { year: 2027, month: ++n }, entries: [] });
    expect(r.status, r.text).toBe(201);
    const id = r.body.id as string;
    const v = await withTenant(ctx.deps.db,
      { companyId: s.companyId, userId: null },
      (t) => startChain(t, s.companyId, id, who.userId, AT, group));
    return { id, version: v };
  };
  /** Voids every open draft, so each inbox test starts empty. */
  const clear = async () => {
    const l = await as(s.hr, "GET", "/v1/pay-runs");
    for (const r of l.body.items as { id: string; status: string }[]) {
      if (r.status === "draft") {
        await as(s.hr, "POST", `/v1/pay-runs/${r.id}/void`);
      }
    }
  };
  const runRow = async (id: string) => (await ctx.deps.db.query<{
    pay_group: string | null; chain_version: number | null }>(
    "SELECT pay_group, chain_version FROM pay_runs WHERE id = $1", [id]))[0]!;

  beforeAll(async () => {
    ctx = await makeApp({ mfaRecentMinutes: 15,
      start: "2028-01-05T08:00:00.000Z" });
    s = await seedCompany(ctx, "groups");
    owner2 = await addOwner(ctx, s);
    hr2 = await member(ctx, s.owner, s.companyId, "hr2.groups@example.com",
      "hr");
  });

  it("403 matrix: owner sets, owner and HR read, nobody else", async () => {
    for (const u of [s.hr, s.manager, s.employee]) {
      expect(code(await as(u, "PUT", "/v1/pay-group-chains/ops",
        { steps: TWO }))).toBe("FORBIDDEN");
    }
    for (const u of [s.manager, s.employee]) {
      expect(code(await as(u, "GET", "/v1/pay-group-chains")))
        .toBe("FORBIDDEN");
      expect(code(await as(u, "GET", "/v1/pay-group-chains/ops")))
        .toBe("FORBIDDEN");
    }
    expect((await as(s.hr, "GET", "/v1/pay-group-chains")).status)
      .toBe(200);
  });

  it("a group with no chain shows the company's, marked inherited",
    async () => {
      const g = await as(s.hr, "GET", "/v1/pay-group-chains/ops");
      expect(g.body).toMatchObject({ group: "ops", inherited: true,
        configured: false, version: 0 });
      expect(g.body.steps).toHaveLength(3);
      expect((await as(s.hr, "GET", "/v1/pay-group-chains")).body.items)
        .toEqual([]);
      expect((await as(s.hr, "GET", "/v1/pay-group-chains/Bad_Key"))
        .status).toBe(400);
    });

  it("set per group: versioned, rules as the company chain, audited",
    async () => {
      const put = (group: string, steps: unknown) => as(s.owner, "PUT",
        `/v1/pay-group-chains/${group}`, { steps });
      expect(code(await put("ops", [TWO[1], TWO[0]])))
        .toBe("VALIDATION_FAILED");
      expect(code(await put("ops", [TWO[0], { who: "owner",
        mfaStepUp: false }]))).toBe("VALIDATION_FAILED");
      // A finance step with no ledger entity could never be signed.
      expect(code(await put("ops", THREE))).toBe("VALIDATION_FAILED");
      const one = await put("ops", TWO);
      expect(one.status, one.text).toBe(200);
      expect(one.body).toMatchObject({ group: "ops", inherited: false,
        configured: true, version: 1 });
      expect((await put("ops", TWO)).body.version).toBe(2);
      expect((await put("depot", TWO)).body.version).toBe(1);
      const list = (await as(s.hr, "GET", "/v1/pay-group-chains")).body;
      expect(list.items.map((x: { group: string }) => x.group))
        .toEqual(["depot", "ops"]);
      // The company chain is untouched.
      expect((await as(s.hr, "GET", "/v1/pay-run-chain")).body)
        .toMatchObject({ configured: false, version: 0 });
      const audit = (await as(s.owner, "GET", "/v1/audit-events")).body
        .items.filter((e: { action: string }) =>
          e.action === "pay-group-chain.updated");
      expect(audit).toHaveLength(3);
      // Insert-only: the app role cannot change or remove a version.
      await expect(withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (t) => t.query(
          "DELETE FROM pay_group_chain_versions WHERE company_id = $1",
          [s.companyId]))).rejects.toThrow(/permission denied/);
      await expect(withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (t) => t.query(
          "UPDATE pay_group_chain_versions SET version = 9 WHERE " +
          "company_id = $1", [s.companyId]))).rejects.toThrow(
        /permission denied/);
    });

  it("a run records its group's chain version; else the company's",
    async () => {
      const a = await runIn("ops");
      expect(a.version).toBe(2);
      expect(await runRow(a.id)).toEqual({ pay_group: "ops",
        chain_version: 2 });
      // No chain anywhere: the run keeps the two-step behaviour.
      const b = await runIn("nogroup");
      expect(b.version).toBeNull();
      expect(await runRow(b.id)).toEqual({ pay_group: null,
        chain_version: null });
      expect((await as(owner2, "POST", `/v1/pay-runs/${b.id}/approve`))
        .status).toBe(200);
    });

  it("an inbox task per step: appears, signs from the inbox, goes",
    async () => {
      await clear();
      const r = await runIn("ops");
      // Step 2 is the owner: only an owner other than the preparer sees
      // it; the preparer, a second HR, a manager, an employee do not.
      for (const u of [s.hr, hr2, s.manager, s.employee]) {
        expect(await kinds(u), u.email).toEqual([]);
      }
      const mine = await kinds(owner2);
      expect(mine).toHaveLength(1);
      expect(mine[0]).toMatchObject({ approvalId: r.id, stepOrder: 2,
        stepCount: 2, subjectType: "pay-run-step-owner" });
      // A stale step is refused; the preparer is refused by the step.
      expect(code(await as(owner2, "POST",
        `/v1/approvals/${r.id}/approve`, { stepOrder: 1 })))
        .toBe("APPROVAL_STEP_CHANGED");
      expect(code(await as(s.hr, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 2 }))).toBe("SOD_VIOLATION");
      for (const u of [s.manager, s.employee]) {
        expect(code(await as(u, "POST", `/v1/approvals/${r.id}/approve`,
          { stepOrder: 2 }))).toBe("NOT_FOUND");
      }
      const ok = await as(owner2, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 2 });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body).toMatchObject({ id: r.id, status: "approved",
        currentStep: null });
      expect(ok.body.steps.map((x: { status: string }) => x.status))
        .toEqual(["approved", "approved"]);
      expect((await as(s.hr, "GET", `/v1/pay-runs/${r.id}`)).body)
        .toMatchObject({ status: "approved", approvedBy: owner2.userId });
      expect(await kinds(owner2)).toEqual([]);
    });

  it("separation of duties holds from the inbox: the maker cannot sign",
    async () => {
      await clear();
      const r = await runIn("ops", owner2);
      expect(await kinds(owner2)).toEqual([]);
      expect(code(await as(owner2, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 2 }))).toBe("SOD_VIOLATION");
      expect(await kinds(s.owner)).toHaveLength(1);
      // A voided run leaves the inbox.
      expect((await as(s.hr, "POST", `/v1/pay-runs/${r.id}/void`)).status)
        .toBe(200);
      expect(await kinds(s.owner)).toEqual([]);
    });

  it("a finance step shows to the approve-grant holder only, then the owner",
    async () => {
      const e = "00000000-0000-4000-8000-0000000000e8";
      await ctx.deps.db.query(`INSERT INTO ledger_entities (id, company_id,
        code, name, mode, fiscal_year_start_month, created_by, created_at)
        VALUES ($1, $2, 'MAIN', 'Main', 'sub-ledger', 1, $3, $4)`,
      [e, s.companyId, s.owner.userId, AT]);
      await ctx.deps.db.query(`INSERT INTO finance_grants (id, company_id,
        entity_id, user_id, grant_name, expires_at, proposed_by,
        proposed_at) VALUES ($1, $2, $3, $4, 'approve',
        '2099-01-01T00:00:00Z', $5, $6)`,
      [GRANT, s.companyId, e, hr2.userId, s.owner.userId, AT]);
      await ctx.deps.db.query(`UPDATE finance_grants SET status = 'active',
        decided_by = $2, decided_at = $3, step_up_checked = true
        WHERE id = $1`, [GRANT, owner2.userId, AT]);
      expect((await as(s.owner, "PUT", "/v1/pay-group-chains/fin",
        { steps: THREE })).status).toBe(200);
      await clear();
      const r = await runIn("fin");
      expect(await kinds(owner2)).toEqual([]);
      expect(await kinds(s.hr)).toEqual([]);
      const fin = await kinds(hr2);
      expect(fin).toHaveLength(1);
      expect(fin[0]).toMatchObject({ approvalId: r.id, stepOrder: 2,
        stepCount: 3, subjectType: "pay-run-step-finance" });
      expect(code(await as(owner2, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 2 }))).toBe("FORBIDDEN");
      const mid = await as(hr2, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 2 });
      expect(mid.status, mid.text).toBe(200);
      expect(mid.body).toMatchObject({ status: "pending", currentStep: 3 });
      // Signed: gone for the finance person, now the owner's.
      expect(await kinds(hr2)).toEqual([]);
      expect((await kinds(owner2)).map((t) => t.subjectType))
        .toEqual(["pay-run-step-owner"]);
      const done = await as(owner2, "POST", `/v1/approvals/${r.id}/approve`,
        { stepOrder: 3 });
      expect(done.body.status).toBe("approved");
    });

  it("an ordinary approval id still goes the ordinary way", async () => {
    expect(code(await as(s.owner, "POST",
      "/v1/approvals/00000000-0000-4000-8000-00000000abcd/approve",
      { stepOrder: 1 }))).toBe("NOT_FOUND");
  });
});
