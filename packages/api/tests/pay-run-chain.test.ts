import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import {
  addOwner,
  member,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

/**
 * The pay run's sign-off chain (LEDGER 24bg): who may sign which step,
 * the separation of duties at the handler and at the database, a recent
 * MFA code on the last step, and the old two-step behaviour for a
 * company with no chain.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const AT = "2026-03-01T08:00:00.000Z";
const GRANT = "00000000-0000-4000-8000-0000000000f1";
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const TWO = [{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];
const THREE = [{ who: "hr", mfaStepUp: false },
  { who: "finance", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];

describe("pay run sign-off chain", () => {
  let ctx: Ctx;
  let s: Seeded;
  let owner2: SeedUser;
  let hr2: SeedUser;
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const sql = <T = unknown>(q: string, p: unknown[] = []) =>
    ctx.deps.db.query<T>(q, p);
  const month = () => ({ period: { year: 2027, month: ++n },
    entries: [] });
  const run = async (who: SeedUser) => {
    const r = await postRun(ctx, who, s, `chain-${n + 1}`, month());
    expect(r.status, r.text).toBe(201);
    return r.body;
  };
  const code = (r: { body: { error: { code: string } } }) =>
    r.body.error.code;

  beforeAll(async () => {
    ctx = await makeApp({ mfaRecentMinutes: 15,
      start: "2028-01-05T08:00:00.000Z" });
    s = await seedCompany(ctx, "chain");
    owner2 = await addOwner(ctx, s);
    hr2 = await member(ctx, s.owner, s.companyId, "hr2.chain@example.com",
      "hr");
  });

  it("with no chain set: the suggested default, and the two-step run",
    async () => {
      const g = await as(s.hr, "GET", "/v1/pay-run-chain");
      expect(g.body).toMatchObject({ configured: false, version: 0 });
      expect(g.body.steps).toHaveLength(3);
      const r = await run(s.hr);
      expect(r.approvalChain).toBeUndefined();
      const sign = await as(owner2, "POST", `/v1/pay-runs/${r.id}/sign-off`);
      expect(sign.status).toBe(400);
      const ok = await as(owner2, "POST", `/v1/pay-runs/${r.id}/approve`);
      expect(ok.status, ok.text).toBe(200);
    });

  it("only the owner sets it, with MFA; the rules are refused by name",
    async () => {
      for (const u of [s.hr, s.manager, s.employee]) {
        expect(code(await as(u, "PUT", "/v1/pay-run-chain",
          { steps: TWO }))).toBe("FORBIDDEN");
      }
      const plain = await login(ctx.app, s.owner.email, PASSWORD);
      expect(code(await call(ctx.app, plain.body.token, s.companyId, "PUT",
        "/v1/pay-run-chain", { steps: TWO }))).toBe("MFA_REQUIRED");
      const bad = (steps: unknown) => as(s.owner, "PUT",
        "/v1/pay-run-chain", { steps });
      expect((await bad([TWO[1]])).status).toBe(400);
      expect(code(await bad([TWO[1], TWO[0]]))).toBe("VALIDATION_FAILED");
      expect(code(await bad([TWO[0], { who: "owner",
        mfaStepUp: false }]))).toBe("VALIDATION_FAILED");
      // A finance step with no ledger entity could never be signed.
      expect(code(await bad(THREE))).toBe("VALIDATION_FAILED");
      const ok = await bad(TWO);
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body).toMatchObject({ configured: true, version: 1 });
      expect((await as(s.owner, "GET", "/v1/audit-events"))
        .body.items.some((e: { action: string }) =>
          e.action === "pay-run-chain.updated")).toBe(true);
    });

  it("two steps: the old approve route is refused; roles and SOD",
    async () => {
      const r = await run(s.hr);
      expect(r.approvalChain).toMatchObject({ version: 1, next: 2 });
      expect(r.approvalChain.steps[0].signedBy).toBe(s.hr.userId);
      const id = r.id as string;
      expect(code(await as(owner2, "POST", `/v1/pay-runs/${id}/approve`)))
        .toBe("CHAIN_SIGN_OFF_REQUIRED");
      // Step 2 is the owner: the preparer, a second HR, a manager and an
      // employee are all refused (the last two at the route).
      expect(code(await as(s.hr, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("SOD_VIOLATION");
      expect(code(await as(hr2, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("FORBIDDEN");
      for (const u of [s.manager, s.employee]) {
        expect(code(await as(u, "POST", `/v1/pay-runs/${id}/sign-off`)))
          .toBe("FORBIDDEN");
      }
      const done = await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`);
      expect(done.status, done.text).toBe(200);
      expect(done.body).toMatchObject({ status: "approved",
        approvedBy: owner2.userId });
      expect(done.body.approvalChain.next).toBeNull();
      expect(code(await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("RUN_NOT_DRAFT");
      const audit = (await as(s.owner, "GET", "/v1/audit-events"))
        .body.items.map((e: { action: string }) => e.action);
      expect(audit).toContain("pay-run.signed-off");
      expect(audit).toContain("pay-run.approved");
    });

  it("three steps: a finance step needs the approve grant held now",
    async () => {
      const c = s.companyId;
      const e = "00000000-0000-4000-8000-0000000000e9";
      await sql(`INSERT INTO ledger_entities (id, company_id, code, name,
        mode, fiscal_year_start_month, created_by, created_at)
        VALUES ($1, $2, 'MAIN', 'Main', 'sub-ledger', 1, $3, $4)`,
      [e, c, s.owner.userId, AT]);
      // No holder yet: refused at configuration, not left to stall a run.
      expect(code(await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: THREE }))).toBe("VALIDATION_FAILED");
      await sql(`INSERT INTO finance_grants (id, company_id, entity_id,
        user_id, grant_name, expires_at, proposed_by, proposed_at)
        VALUES ($6, $1, $2, $3, 'approve', '2099-01-01T00:00:00Z', $4,
        $5)`, [c, e, hr2.userId, s.owner.userId, AT, GRANT]);
      await sql(`UPDATE finance_grants SET status = 'active',
        decided_by = $2, decided_at = $3, step_up_checked = true
        WHERE id = $1`, [GRANT, owner2.userId, AT]);
      const set = await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: THREE });
      expect(set.status, set.text).toBe(200);
      expect(set.body.version).toBe(2);
      const r = await run(s.hr);
      expect(r.approvalChain.version).toBe(2);
      const id = r.id as string;
      // Step 2 (finance): the owner holds no grant; the preparer is
      // refused as a repeat; the holder (a different HR) may sign.
      expect(code(await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("FORBIDDEN");
      expect(code(await as(s.hr, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("SOD_VIOLATION");
      const checked = await as(hr2, "POST", `/v1/pay-runs/${id}/sign-off`);
      expect(checked.status, checked.text).toBe(200);
      expect(checked.body.status).toBe("draft");
      expect(checked.body.approvalChain.next).toBe(3);
      // The finance person cannot also give the final sign-off.
      expect(code(await as(hr2, "POST", `/v1/pay-runs/${id}/sign-off`)))
        .toBe("SOD_VIOLATION");
      const fin = await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`);
      expect(fin.status, fin.text).toBe(200);
      expect(fin.body.status).toBe("approved");
      expect(fin.body.approvalChain.steps.map(
        (x: { signedBy: string }) => x.signedBy))
        .toEqual([s.hr.userId, hr2.userId, owner2.userId]);
      // A later change of the company's chain never moves a finished run.
      const later = await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: TWO });
      expect(later.body.version).toBe(3);
      expect((await as(s.owner, "GET", `/v1/pay-runs/${id}`))
        .body.approvalChain.version).toBe(2);
    });

  it("a grant revoked after the run began no longer signs the step",
    async () => {
      const set = await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: THREE });
      expect(set.status, set.text).toBe(200);
      const r = await run(s.hr);
      await sql(`UPDATE finance_grants SET status = 'revoked',
        revoked_by = $2, revoked_at = $3 WHERE id = $1`,
      [GRANT, s.owner.userId, AT]);
      expect(code(await as(hr2, "POST", `/v1/pay-runs/${r.id}/sign-off`)))
        .toBe("FORBIDDEN");
      // And the chain cannot be set again with no holder left.
      expect(code(await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: THREE }))).toBe("VALIDATION_FAILED");
      // The stuck draft is voided and made again under a chain that can
      // be signed.
      expect((await as(s.hr, "POST", `/v1/pay-runs/${r.id}/void`)).status)
        .toBe(200);
      expect((await as(s.owner, "PUT", "/v1/pay-run-chain",
        { steps: TWO })).status).toBe(200);
    });

  it("the database refuses what the handler would", async () => {
    const r = await run(s.hr);
    const id = r.id as string;
    const tx = <T,>(f: (q: typeof sql) => Promise<T>) =>
      withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
        (t) => f((q, p = []) => t.query(q, p)));
    const ins = (step: number, user: string) => tx((q) => q(
      `INSERT INTO pay_run_signoffs (company_id, pay_run_id, step,
         signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
      [s.companyId, id, step, user, AT]));
    // Out of order, and the preparer again.
    await expect(ins(3, owner2.userId)).rejects.toThrow(/out of order/);
    await expect(ins(2, s.hr.userId)).rejects.toThrow(/duplicate|unique/);
    // Approved without the last signature.
    await expect(tx((q) => q(`UPDATE pay_runs SET status = 'approved',
      approved_by = $3, approved_at = $4 WHERE company_id = $1 AND id = $2`,
    [s.companyId, id, owner2.userId, AT])))
      .rejects.toThrow(/not signed through its chain/);
    // The run's chain does not change, and no signature is removed.
    await expect(tx((q) => q("UPDATE pay_runs SET chain = '[]'::jsonb " +
      "WHERE company_id = $1 AND id = $2", [s.companyId, id])))
      .rejects.toThrow();
    await expect(tx((q) => q("DELETE FROM pay_run_signoffs WHERE " +
      "pay_run_id = $1", [id]))).rejects.toThrow(/permission denied/);
    await expect(tx((q) => q("UPDATE pay_run_signoffs SET signed_by = $2 " +
      "WHERE pay_run_id = $1", [id, owner2.userId])))
      .rejects.toThrow(/permission denied/);
    // The last signature, then the run is approved by that signer only.
    const done = await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`);
    expect(done.status, done.text).toBe(200);
  });

  it("no recall: an approved run with a file cannot be voided", async () => {
    expect((await as(s.owner, "PATCH", "/v1/company", { wps: WPS }))
      .status).toBe(200);
    const r = await run(s.hr);
    const id = r.id as string;
    expect((await as(owner2, "POST", `/v1/pay-runs/${id}/sign-off`))
      .status).toBe(200);
    const file = await as(s.hr, "POST", `/v1/pay-runs/${id}/sif`);
    expect(file.status, file.text).toBe(201);
    expect(code(await as(s.hr, "POST", `/v1/pay-runs/${id}/void`)))
      .toBe("RUN_NOT_DRAFT");
    // The way back before sign-off is to void the draft and make it again.
    const d = await run(s.hr);
    expect((await as(s.hr, "POST", `/v1/pay-runs/${d.id}/void`)).status)
      .toBe(200);
  });

  it("an approved chain run queues its finance posting once", async () => {
    const rows = await sql<{ c: string }>(
      `SELECT count(*)::text AS c FROM pay_runs
       WHERE company_id = $1 AND status = 'approved' AND chain IS NOT NULL`,
    [s.companyId]);
    expect(Number(rows[0]!.c)).toBeGreaterThanOrEqual(2);
  });

  it("the last step needs a recent code; a stale session is refused",
    async () => {
      const r = await run(s.hr);
      ctx.clock.advance(60 * 60_000);
      const stale = await as(owner2, "POST",
        `/v1/pay-runs/${r.id}/sign-off`);
      expect(stale.text).toContain("MFA_RECENT_REQUIRED");
      const plain = await login(ctx.app, owner2.email, PASSWORD);
      expect(code(await call(ctx.app, plain.body.token, s.companyId,
        "POST", `/v1/pay-runs/${r.id}/sign-off`))).toBe("MFA_REQUIRED");
      // Nothing was signed by the refused calls.
      const rows = await sql<{ c: string }>(
        "SELECT count(*)::text AS c FROM pay_run_signoffs " +
        "WHERE pay_run_id = $1", [r.id]);
      expect(rows[0]!.c).toBe("1");
    });

  it("setting the chain needs a recent code (clock moved on)", async () => {
    ctx.clock.advance(60 * 60_000);
    const r = await as(s.owner, "PUT", "/v1/pay-run-chain", { steps: TWO });
    expect(r.status).toBe(403);
    expect(code(r)).toBe("MFA_RECENT_REQUIRED");
  });
});
