import { beforeAll, describe, expect, it } from "vitest";
import { bulkEligibility } from "../src/approvals/rich-bulk";
import { richSteps } from "../src/approvals/rich-chain";
import { addDelegation, putRuleSet, revokeDelegation, setRichChains }
  from "../src/approvals/rich-chain-store";
import { handlerMap } from "../src/approvals/subjects";
import { DEFAULT_SUBJECTS } from "../src/expense-app";
import { withTenant } from "../src/db/tenant";
import type { ReqCtx } from "../src/http/context";
import {
  EXPENSE_START, meal, setupExpenses, submitted, type Cats,
} from "./helpers/expense-fixtures";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const TYPE = "expense-claim";
const hrLevel = { name: "HR", roleId: "hr", minAmount: "0" };
const ownerLevel = { name: "Owner", roleId: "owner", minAmount: "0" };
const rules = (...r: unknown[]) => ({ rules: r });
const rule = (id: string, levels: unknown[], extra = {}) =>
  ({ id, priority: 0, levels, ...extra });

describe("richer approval chains (adapter)", () => {
  let ctx: Ctx;
  let s: Seeded;
  let cats: Cats;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  /** Runs `fn` as `u` with a request context, like a route would. */
  const run = <T>(u: SeedUser, role: "owner" | "hr" | "manager" |
    "employee", fn: (rc: ReqCtx) => Promise<T>) =>
    withTenant(ctx.deps.db, { companyId: s.companyId, userId: u.userId },
      (tx) => fn({ tx, deps: ctx.deps, user: { id: u.userId },
        tenant: { companyId: s.companyId, role, employeeId: null } } as
        unknown as ReqCtx));
  const claim = (amount = "30.00") =>
    submitted(ctx, s.employee, s, [meal(cats, amount)]);
  const steps = (c: { approval: { steps: unknown[] } }) =>
    c.approval.steps as { approver: { kind: string; role?: string } }[];
  const eligibleOf = async (approvalId: string) =>
    (await ctx.deps.db.query<{ eligible: string[] }>(
      `SELECT array_to_json(eligible) AS eligible FROM approval_steps
       WHERE request_id = $1 ORDER BY step_order`, [approvalId]))
      .map((r) => r.eligible);

  beforeAll(async () => {
    ctx = await makeApp({ start: EXPENSE_START });
    s = await seedCompany(ctx, "richchain");
    cats = await setupExpenses(ctx, s);
  });

  it("is off by default and the line manager chain is unchanged",
    async () => {
      const c = await claim();
      expect(steps(c)).toHaveLength(1);
      expect(steps(c)[0]?.approver).toEqual({ kind: "line-manager" });
      expect(await eligibleOf(c.approval.id))
        .toEqual([[s.manager.userId]]);
    });

  it("stays off without a rule set even when the policy is on",
    async () => {
      await run(s.owner, "owner", (rc) => setRichChains(rc, true));
      const c = await claim("31.00");
      expect(steps(c)[0]?.approver).toEqual({ kind: "line-manager" });
    });

  it("stays off with a rule set while the policy is off", async () => {
    await run(s.owner, "owner", (rc) => setRichChains(rc, false));
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE,
      rules(rule("all", [hrLevel]))));
    const c = await claim("32.00");
    expect(steps(c)[0]?.approver).toEqual({ kind: "line-manager" });
  });

  it("uses the stored rule set when both are present", async () => {
    await run(s.owner, "owner", (rc) => setRichChains(rc, true));
    const c = await claim("33.00");
    expect(steps(c)[0]?.approver).toEqual({ kind: "role", role: "hr" });
    expect(await eligibleOf(c.approval.id)).toEqual([[s.hr.userId]]);
    const r = await as(s.hr, "POST",
      `/v1/approvals/${c.approval.id}/approve`, { stepOrder: 1 });
    expect(r.status, r.text).toBe(200);
    const mgr = await as(s.manager, "POST", `/v1/approvals/${
      (await claim("34.00")).approval.id}/approve`, { stepOrder: 1 });
    expect(mgr.status).toBe(403);
  });

  it("routes by a condition on the document, falling through", async () => {
    const big = { kind: "number", field: "amount", op: "gte",
      value: "100000" };
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, rules(
      rule("big", [ownerLevel], { priority: 1, when: big }),
      rule("small", [hrLevel]))));
    const small = await claim("35.00");
    expect(steps(small)[0]?.approver).toEqual({ kind: "role", role: "hr" });
    const large = await claim("1500.00");
    expect(steps(large)[0]?.approver).toEqual(
      { kind: "role", role: "owner" });
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, rules(
      rule("big", [ownerLevel], { when: big }))));
    const none = await claim("36.00");
    expect(steps(none)[0]?.approver).toEqual({ kind: "line-manager" });
  });

  it("sends a manager level up the reporting line", async () => {
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, rules(
      rule("mgr", [{ name: "Manager", approverType: "LINE_MANAGER",
        roleId: "hr", minAmount: "0" }]))));
    const c = await claim("37.00");
    expect(await eligibleOf(c.approval.id)).toEqual([[s.manager.userId]]);
  });

  it("falls back to the next role when nobody holds the first", async () => {
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, rules(
      rule("named", [{ name: "Me", userIds: [s.employee.userId],
        minAmount: "0" }]))));
    const c = await claim("38.00");
    expect(steps(c)[0]?.approver).toEqual({ kind: "role", role: "hr" });
  });

  it("adds a delegate who can then decide, until revoked", async () => {
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE,
      rules(rule("all", [hrLevel]))));
    const id = await run(s.hr, "hr", (rc) => addDelegation(rc, {
      toUserId: s.manager.userId, startsOn: "2026-03-20",
      endsOn: "2026-03-25", subjectTypes: [TYPE] }));
    const c = await claim("39.00");
    expect(await eligibleOf(c.approval.id)).toEqual(
      [[s.hr.userId, s.manager.userId].sort()]);
    const ok = await as(s.manager, "POST",
      `/v1/approvals/${c.approval.id}/approve`, { stepOrder: 1 });
    expect(ok.status, ok.text).toBe(200);
    await run(s.hr, "hr", (rc) => revokeDelegation(rc, id.id));
    const d = await claim("40.00");
    expect(await eligibleOf(d.approval.id)).toEqual([[s.hr.userId]]);
  });

  it("refuses a delegation to oneself and one that is too long",
    async () => {
      const bad = (over: object) => run(s.hr, "hr", (rc) =>
        addDelegation(rc, { toUserId: s.manager.userId,
          startsOn: "2026-03-20", endsOn: "2026-03-25", subjectTypes: [],
          ...over }));
      await expect(bad({ toUserId: s.hr.userId })).rejects.toMatchObject(
        { code: "VALIDATION_FAILED" });
      await expect(bad({ endsOn: "2027-12-31" })).rejects.toMatchObject(
        { code: "VALIDATION_FAILED" });
    });

  it("refuses a rule set that does not read, or names an unusable role",
    async () => {
      await expect(run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE,
        { rules: [] }))).rejects.toMatchObject({ code: "CHAIN_INVALID" });
      await expect(run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE,
        rules(rule("x", [{ name: "N", roleId: "manager",
          minAmount: "0" }])))))
        .rejects.toMatchObject({ code: "CHAIN_INVALID" });
    });

  it("keeps versions and writes audit entries", async () => {
    const rows = await ctx.deps.db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM approval_flow_rule_sets
       WHERE company_id = $1`, [s.companyId]);
    expect(rows[0]!.n).toBeGreaterThan(3);
    const audit = await ctx.deps.db.query<{ action: string }>(
      `SELECT DISTINCT action FROM audit_events WHERE company_id = $1
       AND action LIKE 'approval-flow.%' ORDER BY action`, [s.companyId]);
    expect(audit.map((a) => a.action)).toEqual([
      "approval-flow.delegation-added", "approval-flow.delegation-revoked",
      "approval-flow.policy-set", "approval-flow.rules-set"]);
  });

  it("returns nothing to the spine when the policy is switched off",
    async () => {
      await run(s.owner, "owner", (rc) => setRichChains(rc, false));
      const out = await run(s.owner, "owner", (rc) => richSteps(rc, {
        type: TYPE, subjectId: "x", submitterUserId: s.employee.userId,
        excluded: [], facts: {} as never }));
      expect(out).toBeUndefined();
    });

  it("screens bulk requests by the stored limits", async () => {
    await run(s.owner, "owner", (rc) => setRichChains(rc, true));
    const set = rules(rule("all", [hrLevel]));
    const handlers = handlerMap(DEFAULT_SUBJECTS);
    const a = await claim("41.00");
    const b = await claim("900.00");
    const ids = [a.approval.id, b.approval.id];
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, set));
    const off = await run(s.hr, "hr", (rc) =>
      bulkEligibility(rc, handlers, ids));
    expect(off.allowed).toEqual([]);
    expect(off.refused.map((r) => r.reason?.code))
      .toEqual(["BULK_OFF", "BULK_OFF"]);
    await run(s.owner, "owner", (rc) => putRuleSet(rc, TYPE, {
      ...set, bulk: { enabled: true, max: 10, maxItem: "10000",
        maxTotal: "50000" } }));
    const on = await run(s.hr, "hr", (rc) =>
      bulkEligibility(rc, handlers, ids));
    expect(on.allowed.map((i) => i.id)).toEqual([a.approval.id]);
    expect(on.refused[0]?.reason?.code).toBe("BULK_OVER_ITEM");
    await run(s.owner, "owner", (rc) => setRichChains(rc, false));
    await expect(run(s.hr, "hr", (rc) =>
      bulkEligibility(rc, handlers, ids)))
      .rejects.toMatchObject({ code: "BULK_OFF" });
  });
});
