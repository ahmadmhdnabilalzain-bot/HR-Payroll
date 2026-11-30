import { ApiErrorBody, ProPortalCase, routeById } from "@payroll/contract";
import { beforeEach, describe, expect, it } from "vitest";
import { hashProToken, isProToken } from "../src/pro/token";
import {
  join,
  mfaToken,
  recorder,
  type Hit,
} from "./helpers/api-flow";
import { proFlow } from "./helpers/conformance-pro";
import {
  call,
  login,
  makeApp,
  signup,
  type Account,
} from "./helpers/test-app";

/**
 * The PRO share portal (LEDGER 24ae item 7, 24df): the token is
 * stored only as a hash; a link expires, can be revoked, is rate
 * limited; every create, first open and revoke is audited; the public
 * view carries the case's own fields and nothing else.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;

const NEW_CASE = { paperKind: "labour-card",
  requestType: "Renew a labour card", holderName: "Sample Holder",
  request: "Renew before the end date.", neededBy: "2026-12-20" };
const DAY = 86_400_000;

describe("PRO share portal", () => {
  let ctx: Ctx;
  let o: Account;
  const hr = (method: string, path: string, body?: unknown) =>
    call(ctx.app, o.token, o.companyId, method, path, body);
  const pub = (method: string, path: string, body?: unknown,
    ip = "192.0.2.10") =>
    call(ctx.app, null, null, method, path, body,
      { "x-forwarded-for": ip });
  const make = async (linkExpiresInDays?: number) => {
    const r = await hr("POST", "/v1/pro/cases",
      { ...NEW_CASE, linkExpiresInDays });
    expect(r.status, r.text).toBe(201);
    return r.body as { case: { id: string; ref: string };
      link: { id: string }; token: string };
  };
  const sql = (q: string, p: unknown[] = []) =>
    ctx.deps.db.query<Record<string, any>>(q, p);

  beforeEach(async () => {
    ctx = await makeApp({ trustProxyHops: 1 });
    o = await signup(ctx.app, "proowner");
  });

  it("references run PRO-0001, PRO-0002 per company", async () => {
    const a = await make();
    const b = await make();
    expect([a.case.ref, b.case.ref]).toEqual(["PRO-0001", "PRO-0002"]);
    const other = await signup(ctx.app, "otherpro");
    const r = await call(ctx.app, other.token, other.companyId, "POST",
      "/v1/pro/cases", NEW_CASE);
    expect(r.body.case.ref).toBe("PRO-0001");
  });

  it("stores the token only as a SHA-256 hash", async () => {
    const m = await make();
    expect(isProToken(m.token)).toBe(true);
    expect(Buffer.from(m.token.slice(4), "base64url").length).toBe(32);
    const rows = await sql("SELECT * FROM pro_share_links");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).toBe(hashProToken(m.token));
    // No column holds the token text, in whole or in part.
    expect(JSON.stringify(rows)).not.toContain(m.token);
    expect(JSON.stringify(rows)).not.toContain(m.token.slice(4));
    // HR reads never return it again.
    const detail = await hr("GET", `/v1/pro/cases/${m.case.id}`);
    expect(detail.text).not.toContain(m.token);
    expect(detail.text).not.toContain(hashProToken(m.token));
    const list = await hr("GET", "/v1/pro/cases");
    expect(list.text).not.toContain(m.token);
  });

  it("the public view has the case's own fields and nothing else",
    async () => {
      const m = await make();
      const r = await pub("GET", `/v1/pro/portal/${m.token}`);
      expect(r.status, r.text).toBe(200);
      expect(Object.keys(r.body).sort()).toEqual(Object.keys(
        ProPortalCase.shape).sort());
      expect(r.body).toMatchObject({ ref: "PRO-0001", state: "requested",
        scope: "request", canSubmit: "quotation", quotation: null,
        invoice: null, holderName: "Sample Holder" });
      for (const k of ["raisedBy", "payment", "match", "id", "flags",
        "companyId", "salary", "iban"]) {
        expect(r.text, k).not.toContain(`"${k}"`);
      }
    });

  it("a wrong token is one 404, malformed or unknown", async () => {
    await make();
    const unknown = "prl_" + "A".repeat(43);
    const a = await pub("GET", `/v1/pro/portal/${unknown}`);
    expect(a.status).toBe(404);
    expect(ApiErrorBody.parse(a.body).error.code)
      .toBe("PRO_LINK_INVALID");
    const b = await pub("GET", "/v1/pro/portal/short");
    expect(b.status).toBe(400);
    const c = await pub("POST", `/v1/pro/portal/${unknown}/quotation`,
      { total: "1.00", days: 1 });
    expect(c.status).toBe(404);
  });

  it("an expired link is 410 and does nothing", async () => {
    const m = await make(1);
    expect((await pub("GET", `/v1/pro/portal/${m.token}`)).status)
      .toBe(200);
    ctx.clock.advance(DAY + 1000);
    const r = await pub("GET", `/v1/pro/portal/${m.token}`);
    expect(r.status).toBe(410);
    expect(r.body.error.code).toBe("PRO_LINK_EXPIRED");
    const q = await pub("POST", `/v1/pro/portal/${m.token}/quotation`,
      { total: "100.00", days: 3 });
    expect(q.status).toBe(410);
    expect(await sql("SELECT 1 FROM pro_submissions")).toHaveLength(0);
    const again = await login(ctx.app, o.email, o.password);
    const detail = await call(ctx.app, again.body.token, o.companyId,
      "GET", `/v1/pro/cases/${m.case.id}`);
    expect(detail.body.links[0].status).toBe("expired");
  });

  it("a revoked link is 410, even before it expires", async () => {
    const m = await make();
    const rv = await hr("POST", `/v1/pro/links/${m.link.id}/revoke`);
    expect(rv.status, rv.text).toBe(200);
    expect(rv.body.status).toBe("revoked");
    const r = await pub("GET", `/v1/pro/portal/${m.token}`);
    expect(r.status).toBe(410);
    expect(r.body.error.code).toBe("PRO_LINK_REVOKED");
    // Revoking again changes nothing and adds no second audit line.
    await hr("POST", `/v1/pro/links/${m.link.id}/revoke`);
    const n = await sql("SELECT count(*)::int AS n FROM audit_events " +
      "WHERE action = 'pro.link.revoked'");
    expect(n[0]!.n).toBe(1);
  });

  it("a link is rate limited per address and per link", async () => {
    const m = await make();
    const lim = await makeApp({ trustProxyHops: 1,
      authLimits: { perIpPerMinute: 3 } });
    const acct = await signup(lim.app, "prolim");
    const made = await call(lim.app, acct.token, acct.companyId, "POST",
      "/v1/pro/cases", NEW_CASE);
    const path = `/v1/pro/portal/${made.body.token}`;
    const hit = () => call(lim.app, null, null, "GET", path, undefined,
      { "x-forwarded-for": "192.0.2.20" });
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await hit()).status);
    expect(codes).toEqual([200, 200, 200, 429, 429]);
    const r = await hit();
    expect(r.body.error.code).toBe("RATE_LIMITED");
    expect(r.headers.get("retry-after")).not.toBeNull();
    // Another address still gets in (the per-link limit is higher).
    const ok = await call(lim.app, null, null, "GET", path, undefined,
      { "x-forwarded-for": "192.0.2.21" });
    expect(ok.status).toBe(200);
    expect(m.token).toBeDefined();
  });

  it("the link's own limit holds across addresses", async () => {
    const m = await make();
    const codes: number[] = [];
    for (let i = 0; i < 32; i++) {
      codes.push((await pub("GET", `/v1/pro/portal/${m.token}`, undefined,
        `192.0.2.${100 + i}`)).status);
    }
    expect(codes.filter((c) => c === 200)).toHaveLength(30);
    expect(codes.filter((c) => c === 429)).toHaveLength(2);
    ctx.clock.advance(61_000);
    expect((await pub("GET", `/v1/pro/portal/${m.token}`)).status)
      .toBe(200);
  });

  it("audits create, first open and revoke, with no token in them",
    async () => {
      const m = await make();
      await pub("GET", `/v1/pro/portal/${m.token}`);
      await pub("GET", `/v1/pro/portal/${m.token}`);
      await hr("POST", `/v1/pro/links/${m.link.id}/revoke`);
      const rows = await sql(
        "SELECT action, actor_user_id, data FROM audit_events " +
        "WHERE action LIKE 'pro.%' ORDER BY seq");
      expect(rows.map((r) => r.action)).toEqual(["pro.case.created",
        "pro.link.created", "pro.link.opened", "pro.link.revoked"]);
      expect(rows[2]!.actor_user_id).toBeNull();
      expect(rows[1]!.actor_user_id).toBe(o.userId);
      expect(JSON.stringify(rows)).not.toContain(m.token);
      expect(JSON.stringify(rows)).not.toContain(hashProToken(m.token));
      const d = await hr("GET", `/v1/pro/cases/${m.case.id}`);
      expect(d.body.links[0]).toMatchObject({ opened: 2 });
    });

  it("quotation, invoice, payment and a clean match", async () => {
    const m = await make();
    const q = await pub("POST", `/v1/pro/portal/${m.token}/quotation`,
      { total: "1250.00", days: 10, note: "Typing and agent fee" });
    expect(q.status, q.text).toBe(201);
    expect(q.body).toMatchObject({ ref: "PRO-0001", kind: "quotation" });
    // The request link no longer takes an invoice.
    const wrong = await pub("POST", `/v1/pro/portal/${m.token}/invoice`,
      { number: "INV-1", total: "1250.00" });
    expect(wrong.status).toBe(403);
    expect(wrong.body.error.code).toBe("PRO_LINK_SCOPE");
    const l2 = await hr("POST", `/v1/pro/cases/${m.case.id}/links`,
      { scope: "invoice" });
    expect(l2.status, l2.text).toBe(201);
    await hr("POST", `/v1/pro/cases/${m.case.id}/payment`,
      { total: "1250.00", paidOn: "2026-03-05", method: "transfer" });
    const inv = await pub("POST",
      `/v1/pro/portal/${l2.body.token}/invoice`,
      { number: "INV-2041", total: "1250.00" });
    expect(inv.status, inv.text).toBe(201);
    // The PRO is never told the match.
    expect(inv.text).not.toContain("flags");
    const d = await hr("GET", `/v1/pro/cases/${m.case.id}`);
    expect(d.body.case.state).toBe("invoiced");
    expect(d.body.match).toEqual({ quotationTotal: "1250.00",
      invoiceTotal: "1250.00", paidTotal: "1250.00", flags: [] });
    expect(d.body.submissions.map((s: any) => s.kind))
      .toEqual(["quotation", "invoice"]);
    expect(d.body.submissions[0].days).toBe(10);
    const closed = await hr("POST", `/v1/pro/cases/${m.case.id}/close`);
    expect(closed.status, closed.text).toBe(200);
    expect(closed.body.state).toBe("closed");
    const after = await pub("GET", `/v1/pro/portal/${l2.body.token}`);
    expect(after.body.canSubmit).toBeNull();
    expect(after.body.invoice).toMatchObject({ total: "1250.00",
      reference: "INV-2041" });
  });

  it("flags a different total, a duplicate and a different payment",
    async () => {
      const m = await make();
      await pub("POST", `/v1/pro/portal/${m.token}/quotation`,
        { total: "1000.00", days: 5 });
      const l2 = await hr("POST", `/v1/pro/cases/${m.case.id}/links`,
        { scope: "invoice" });
      const t = l2.body.token as string;
      await hr("POST", `/v1/pro/cases/${m.case.id}/payment`,
        { total: "1000.00", paidOn: "2026-03-05", method: "cheque" });
      await pub("POST", `/v1/pro/portal/${t}/invoice`,
        { number: "INV-9", total: "1100.00" });
      await pub("POST", `/v1/pro/portal/${t}/invoice`,
        { number: "INV-9", total: "1100.00" });
      const d = await hr("GET", `/v1/pro/cases/${m.case.id}`);
      expect(d.body.match.flags.sort()).toEqual(["different-from-payment",
        "different-total", "duplicate-invoice"]);
      const subs = d.body.submissions.filter((s: any) =>
        s.kind === "invoice");
      expect(subs[0].flags.sort()).toEqual(["different-from-payment",
        "different-total"]);
      expect(subs[1].flags).toContain("duplicate-invoice");
      // The same invoice number on another case is a duplicate too.
      const n = await make();
      await pub("POST", `/v1/pro/portal/${n.token}/quotation`,
        { total: "1100.00", days: 5 });
      const l3 = await hr("POST", `/v1/pro/cases/${n.case.id}/links`,
        { scope: "invoice" });
      await pub("POST", `/v1/pro/portal/${l3.body.token}/invoice`,
        { number: " inv-9 ", total: "1100.00" });
      const d2 = await hr("GET", `/v1/pro/cases/${n.case.id}`);
      expect(d2.body.match.flags).toEqual(["duplicate-invoice"]);
    });

  it("refuses out-of-order steps", async () => {
    const m = await make();
    const early = await hr("POST", `/v1/pro/cases/${m.case.id}/links`,
      { scope: "invoice" });
    expect(early.body.error.code).toBe("PRO_QUOTATION_REQUIRED");
    const pay = await hr("POST", `/v1/pro/cases/${m.case.id}/payment`,
      { total: "1.00", paidOn: "2026-03-05", method: "transfer" });
    expect(pay.body.error.code).toBe("PRO_QUOTATION_REQUIRED");
    const close = await hr("POST", `/v1/pro/cases/${m.case.id}/close`);
    expect(close.body.error.code).toBe("PRO_CASE_NOT_READY");
  });

  it("a closed case takes nothing more", async () => {
    const m = await make();
    await pub("POST", `/v1/pro/portal/${m.token}/quotation`,
      { total: "10.00", days: 1 });
    const l2 = await hr("POST", `/v1/pro/cases/${m.case.id}/links`,
      { scope: "invoice" });
    await pub("POST", `/v1/pro/portal/${l2.body.token}/invoice`,
      { number: "A-1", total: "10.00" });
    await hr("POST", `/v1/pro/cases/${m.case.id}/payment`,
      { total: "10.00", paidOn: "2026-03-05", method: "transfer" });
    await hr("POST", `/v1/pro/cases/${m.case.id}/close`);
    const r = await pub("POST", `/v1/pro/portal/${l2.body.token}/invoice`,
      { number: "A-2", total: "10.00" });
    expect(r.body.error.code).toBe("PRO_CASE_CLOSED");
    const again = await hr("POST", `/v1/pro/cases/${m.case.id}/close`);
    expect(again.body.error.code).toBe("PRO_CASE_CLOSED");
  });

  it("only owner and hr use the internal routes; no sign-in is 401",
    async () => {
      const m = await make();
      const r = await call(ctx.app, null, null, "GET", "/v1/pro/cases");
      expect(r.status).toBe(401);
      const other = await signup(ctx.app, "stranger");
      const x = await call(ctx.app, other.token, other.companyId, "GET",
        `/v1/pro/cases/${m.case.id}`);
      expect(x.status).toBe(404);
      const y = await call(ctx.app, other.token, other.companyId, "POST",
        `/v1/pro/links/${m.link.id}/revoke`);
      expect(y.status).toBe(404);
    });

  it("every PRO route answers its schema (the conformance flow)",
    async () => {
      const hits: Hit[] = [];
      await proFlow(recorder(ctx, hits), { owner: o.token,
        c: o.companyId });
      const ids = ["createProCase", "listProCases", "getProCase",
        "createProLink", "revokeProLink", "recordProPayment",
        "closeProCase", "getProPortal", "submitProQuotation",
        "submitProInvoice"];
      for (const id of ids) {
        const ok = hits.find((h) => h.id === id && h.res.status < 300);
        expect(ok, `${id} never succeeded`).toBeDefined();
        const parsed = routeById(id).response.safeParse(ok!.res.body);
        expect(parsed.success, `${id}: ${parsed.error?.message}`)
          .toBe(true);
      }
    });

  it("a manager or employee is refused every internal route", async () => {
    const m = await make();
    const hit = recorder(ctx, []);
    const owner = await mfaToken(ctx, hit, o.token, o.email);
    const id = m.case.id;
    const routes: [string, string, unknown?][] = [
      ["POST", "/v1/pro/cases", NEW_CASE], ["GET", "/v1/pro/cases"],
      ["GET", `/v1/pro/cases/${id}`],
      ["POST", `/v1/pro/cases/${id}/links`, { scope: "request" }],
      ["POST", `/v1/pro/links/${m.link.id}/revoke`],
      ["POST", `/v1/pro/cases/${id}/payment`, { total: "1.00",
        paidOn: "2026-03-05", method: "transfer" }],
      ["POST", `/v1/pro/cases/${id}/close`]];
    for (const role of ["employee", "manager"]) {
      const j = await join(hit, owner, o.companyId, `${role}@example.com`,
        role);
      for (const [method, path, body] of routes) {
        const r = await call(ctx.app, j.body.token, o.companyId, method,
          path, body);
        expect(r.status, `${role} ${method} ${path}`).toBe(403);
      }
    }
    const detail = await call(ctx.app, owner, o.companyId, "GET",
      `/v1/pro/cases/${id}`);
    expect(detail.body.links[0].status).toBe("active");
  });
});
