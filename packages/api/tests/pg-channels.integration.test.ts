import { afterAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { dispatch, enableWhatsApp, optIn } from "./helpers/channel-jobs";
import { approvalOf, M_PHONE, postHook, waUser } from "./helpers/wa-world";
import {
  EXPENSE_START,
  meal,
  setupExpenses,
  submitted,
} from "./helpers/expense-fixtures";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { seedCompany } from "./helpers/seed";
import { COMPANY_A, seedTwoCompanies } from "./helpers/test-db";
import { call, enableMfa, makeApp, signup } from "./helpers/test-app";
import type { FakeOidc } from "./helpers/fake-oidc";

/**
 * Plan 13's cross-company jobs run SECURITY DEFINER functions as the
 * table owner. Forced RLS applies to that (non-superuser) owner, so
 * only real PostgreSQL shows whether the job-scan policies work.
 */
describe.skipIf(!ADMIN_URL)("Plan 13 jobs on real PostgreSQL", () => {
  afterAll(closeAll);

  it("due deliveries of two companies are found and sent", async () => {
    const { db } = await freshPgPair(4);
    const ctx = await makeApp({ db, start: EXPENSE_START });
    const ids: string[] = [];
    for (const name of ["pgja", "pgjb"]) {
      const s = await seedCompany(ctx, name);
      const cats = await setupExpenses(ctx, s);
      await submitted(ctx, s.employee, s, [meal(cats, "6.00")]);
      ids.push(s.companyId);
    }
    const due = await withTenant(db, { companyId: null, userId: null },
      (tx) => tx.query<{ company_id: string }>(
        "SELECT * FROM due_notification_deliveries($1, 100)",
        [ctx.clock.now.toISOString()]));
    expect([...new Set(due.map((d) => d.company_id))].sort())
      .toEqual(ids.sort());
    expect((await dispatch(ctx)).sent).toBe(2);
  });

  it("the runtime role cannot read deliveries without a tenant",
    async () => {
      const { db } = await freshPgPair(1);
      const ctx = await makeApp({ db, start: EXPENSE_START });
      const s = await seedCompany(ctx, "pgjc");
      const cats = await setupExpenses(ctx, s);
      await submitted(ctx, s.employee, s, [meal(cats, "6.00")]);
      const rows = await withTenant(db, { companyId: null, userId: null },
        (tx) => tx.query("SELECT * FROM notification_deliveries"));
      expect(rows).toEqual([]);
    });

  it("every cross-company function sees both companies", async () => {
    const { db, admin } = await freshPgPair(2);
    await seedTwoCompanies(admin);
    const later = "2099-01-01T00:00:00.000Z";
    await admin.exec(`
      UPDATE channel_opt_ins SET phone_hash = 'hx', status = 'active';
      UPDATE channel_actions SET phone_hash = 'hx',
        status = 'awaiting-reason', reason_until = '${later}';
      UPDATE webhook_deliveries SET status = 'pending',
        next_attempt_at = '2026-01-01T00:00:00Z';
      UPDATE sso_settings SET body =
        '{"jitEmployees":true,"allowedDomains":["acme.test"]}';
      UPDATE employees SET email = 'e@acme.test';
      UPDATE memberships SET employee_id = NULL;
      UPDATE sso_domains SET status = 'verified'
        WHERE company_id = '${COMPANY_A}';`);
    const q = (sql: string, args: unknown[] = []) => withTenant(db,
      { companyId: null, userId: null }, (tx) =>
        tx.query<Record<string, unknown>>(sql, args));
    const now = "2026-03-01T08:00:00.000Z";
    const two = (rows: Record<string, unknown>[]) =>
      new Set(rows.map((r) => r.company_id)).size;
    // Up to two rows, so a second waiting reject is noticed (M8).
    expect(two(await q("SELECT * FROM find_awaiting_reason('hx', $1)",
      [now]))).toBe(2);
    expect(two(await q("SELECT * FROM due_webhook_deliveries($1, 10)",
      [now]))).toBe(2);
    // Only the company that verified the domain (review I4).
    expect(await q(
      "SELECT * FROM sso_jit_candidates('e@acme.test', 'acme.test')"))
      .toEqual([{ company_id: COMPANY_A }]);
    expect(await q("SELECT expire_awaiting_by_phone('hx') AS n"))
      .toEqual([{ n: 2 }]);
    expect(await q("SELECT withdraw_whatsapp_by_phone('hx', $1) AS n",
      [now])).toEqual([{ n: 2 }]);
  });

  it("I2: verifying a number in B ends A's opt-in (tenant tx)",
    async () => {
      const { db } = await freshPgPair(2);
      const ctx = await makeApp({ db, start: EXPENSE_START });
      const a = await seedCompany(ctx, "pgwa");
      const b = await seedCompany(ctx, "pgwb");
      await enableWhatsApp(ctx, a);
      await enableWhatsApp(ctx, b);
      await optIn(ctx, a, a.manager, "+971500000041");
      await optIn(ctx, b, b.hr, "+971500000041");
      const ma = await call(ctx.app, a.manager.token, a.companyId, "GET",
        "/v1/me/channels");
      expect(ma.body.whatsapp.status).toBe("withdrawn");
      const hb = await call(ctx.app, b.hr.token, b.companyId, "GET",
        "/v1/me/channels");
      expect(hb.body.whatsapp.status).toBe("active");
    });

  it("I4: a domain verified in A cannot be claimed by B (tenant tx)",
    async () => {
      const { db } = await freshPgPair(2);
      const ctx = await makeApp({ db, start: EXPENSE_START });
      const a = await seedCompany(ctx, "pgda");
      const b = await seedCompany(ctx, "pgdb");
      const add = await call(ctx.app, a.owner.token, a.companyId, "POST",
        "/v1/sso-settings/domains", { domain: "pg.test" });
      const d = add.body.domains[0];
      ctx.fakes.txt.set(d.txtName, [d.txtValue]);
      const ok = await call(ctx.app, a.owner.token, a.companyId, "POST",
        "/v1/sso-settings/domains/verify", { domain: "pg.test" });
      expect(ok.status, ok.text).toBe(200);
      const claim = await call(ctx.app, b.owner.token, b.companyId, "POST",
        "/v1/sso-settings/domains", { domain: "pg.test" });
      expect(claim.body.error.code).toBe("SSO_DOMAIN_CLAIMED");
    });

  it("M9: the purge removes old counters of both companies", async () => {
    const { db, admin } = await freshPgPair(2);
    await seedTwoCompanies(admin);
    await admin.exec(`UPDATE rate_counters SET window_start = 0`);
    const before = await admin.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM rate_counters");
    expect(before[0]!.n).toBeGreaterThanOrEqual(2);
    const [r] = await withTenant(db, { companyId: null, userId: null },
      (tx) => tx.query<{ counters: number }>(
        "SELECT * FROM purge_channel_state($1)",
        ["2026-03-01T08:00:00.000Z"]));
    expect(r!.counters).toBe(before[0]!.n);
    const after = await admin.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM rate_counters");
    expect(after[0]!.n).toBe(0);
  });

  it("R3: a verify racing the old holder's tap never deadlocks",
    async () => {
      const { db, admin } = await freshPgPair(6);
      const ctx = await makeApp({ db, start: EXPENSE_START });
      for (let round = 0; round < 6; round++) {
        const s = await seedCompany(ctx, `pgrace${round}`);
        const cats = await setupExpenses(ctx, s);
        await enableWhatsApp(ctx, s, { whatsappApprovals: true });
        await waUser(ctx, s, s.manager, M_PHONE);
        const c = await submitted(ctx, s.employee, s, [meal(cats, "41.00")]);
        await dispatch(ctx);
        const btn = (ctx.fakes.outbox.whatsapp.filter((m) =>
          m.toE164 === M_PHONE && "buttonPayloads" in m &&
          m.buttonPayloads.length > 0).at(-1) as
          { buttonPayloads: string[] }).buttonPayloads[0]!;
        const st = await call(ctx.app, s.hr.token, s.companyId, "POST",
          "/v1/me/channels/whatsapp/opt-in", { phone: M_PHONE,
            consentVersion: 1, agreed: true });
        expect(st.status, st.text).toBe(200);
        await dispatch(ctx);
        const code = (ctx.fakes.outbox.whatsapp.filter((m) =>
          m.toE164 === M_PHONE && "templateName" in m &&
          m.templateName === "verify_code_v1").at(-1) as
          { bodyParams: string[] }).bodyParams[0]!;
        const tap = () => postHook(ctx, [{ id: `tap-${round}`,
          from: M_PHONE, payload: btn }]);
        const ver = () => call(ctx.app, s.hr.token, s.companyId, "POST",
          "/v1/me/channels/whatsapp/verify", { code });
        const [t, v] = round % 2 === 1 ? await Promise.all([tap(), ver()])
          : (await Promise.all([ver(), tap()])).reverse() as [
            { status: number }, { status: number; text: string }];
        expect(t.status).toBe(200);
        expect(v.status, (v as { text?: string }).text).toBe(200);
        // Either order is fine; the opt-in and the decision agree.
        const view = await approvalOf(ctx, s, c.approval.id);
        const [m] = await admin.query<{ status: string }>(
          `SELECT status FROM channel_opt_ins WHERE company_id = $1
             AND user_id = $2 ORDER BY created_at LIMIT 1`,
          [s.companyId, s.manager.userId]);
        expect(m!.status).toBe("withdrawn");
        if (view.status === "approved") {
          expect(view.steps[0]!.decidedBy).toBe(s.manager.userId);
        }
      }
    });

  it("R4: 30 parallel wrong-TOTP SSO callbacks stay within the cap",
    async () => {
      const { db } = await freshPgPair(20);
      const ctx = await makeApp({ db });
      const oidc = ctx.deps.channels.oidc as FakeOidc;
      const a = await signup(ctx.app, "pgr4");
      const m = await enableMfa(ctx.app, ctx.clock, a);
      const now = Math.floor(ctx.clock.now.getTime() / 1000);
      let n = 0;
      const mk = (nonce: string) => {
        const code = `r4-${n++}`;
        oidc.codes.set(code, oidc.issuer.idToken({ sub: "g-r4",
          email: a.email, email_verified: true,
          iss: "https://accounts.google.com", aud: "client-google", nonce,
          exp: now + 600, iat: now }));
        return code;
      };
      const ls = await call(ctx.app, m.token, null, "POST",
        "/v1/me/sso-identities/google/link");
      const s0 = oidc.starts.at(-1)!;
      expect((await call(ctx.app, m.token, null, "POST",
        "/v1/auth/sso/google/callback", { code: mk(s0.nonce),
          state: s0.state, binding: ls.body.binding })).status).toBe(200);
      const flows: Record<string, string>[] = [];
      for (let i = 0; i < 30; i++) {
        const r = await ctx.app.request("/v1/auth/sso/google/start", {
          method: "POST", headers: { "content-type": "application/json",
            "x-forwarded-for": `10.0.0.${i}` },
          body: JSON.stringify({ intent: "login" }) });
        const body = await r.json() as { binding: string };
        const st = oidc.starts.at(-1)!;
        flows.push({ code: mk(st.nonce), state: st.state,
          binding: body.binding });
      }
      const wrong = m.code() === "000000" ? "111111" : "000000";
      const rs = await Promise.all(flows.map((f) => call(ctx.app, null,
        null, "POST", "/v1/auth/sso/google/callback", { ...f,
          totp: wrong })));
      const checked = rs.filter((r) =>
        r.body?.error?.code === "INVALID_CREDENTIALS").length;
      expect(checked).toBeLessThanOrEqual(5);
      expect(rs.every((r) => r.status === 401)).toBe(true);
    });

  it("R7: two companies verifying one domain at once: 200 and 409",
    async () => {
      const { db } = await freshPgPair(4);
      const ctx = await makeApp({ db, start: EXPENSE_START });
      const cos = [await seedCompany(ctx, "pgr7a"),
        await seedCompany(ctx, "pgr7b")];
      for (const s of cos) {
        const add = await call(ctx.app, s.owner.token, s.companyId, "POST",
          "/v1/sso-settings/domains", { domain: "race.test" });
        const d = add.body.domains[0];
        const had = ctx.fakes.txt.get(d.txtName) ?? [];
        ctx.fakes.txt.set(d.txtName, [...had, d.txtValue]);
      }
      const rs = await Promise.all(cos.map((s) => call(ctx.app,
        s.owner.token, s.companyId, "POST",
        "/v1/sso-settings/domains/verify", { domain: "race.test" })));
      expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(rs.find((r) => r.status === 409)!.body.error.code)
        .toBe("SSO_DOMAIN_CLAIMED");
    });
});
