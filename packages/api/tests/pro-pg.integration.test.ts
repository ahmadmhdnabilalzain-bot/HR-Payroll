import { afterAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { hashProToken } from "../src/pro/token";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { call, makeApp, signup } from "./helpers/test-app";

/**
 * The PRO share portal on real PostgreSQL with a non-superuser runtime
 * role: the token lookup is a SECURITY DEFINER function run by the
 * table owner under forced row-level security, and references and
 * limits are counted under real concurrency.
 */
const NEW_CASE = { paperKind: "visa", requestType: "Renew a visa" };
const xff = (n: number) => ({ "x-forwarded-for": `192.0.2.${n}` });

describe.skipIf(!ADMIN_URL)("PRO share portal, real PostgreSQL", () => {
  afterAll(closeAll);

  it("a public link opens by token alone and is stored as a hash",
    async () => {
      const { db, admin } = await freshPgPair(6);
      const ctx = await makeApp({ db, trustProxyHops: 1 });
      const o = await signup(ctx.app, "pgpro");
      const made = await call(ctx.app, o.token, o.companyId, "POST",
        "/v1/pro/cases", NEW_CASE);
      expect(made.status, made.text).toBe(201);
      const token = made.body.token as string;
      const rows = await admin.query<{ token_hash: string }>(
        "SELECT token_hash FROM pro_share_links");
      expect(rows.map((r) => r.token_hash))
        .toEqual([hashProToken(token)]);
      const open = await call(ctx.app, null, null, "GET",
        `/v1/pro/portal/${token}`, undefined, xff(1));
      expect(open.status, open.text).toBe(200);
      expect(open.body.ref).toBe("PRO-0001");
      const last = token.endsWith("A") ? "B" : "A";
      const wrong = await call(ctx.app, null, null, "GET",
        `/v1/pro/portal/${token.slice(0, -1)}${last}`, undefined, xff(1));
      expect(wrong.status).toBe(404);
    });

  it("the runtime role cannot read links without a company", async () => {
    const { db } = await freshPgPair(4);
    const ctx = await makeApp({ db, trustProxyHops: 1 });
    const o = await signup(ctx.app, "pgprob");
    await call(ctx.app, o.token, o.companyId, "POST", "/v1/pro/cases",
      NEW_CASE);
    const none = await withTenant(db, { companyId: null, userId: null },
      (tx) => tx.query("SELECT 1 FROM pro_share_links"));
    expect(none).toEqual([]);
    const other = await signup(ctx.app, "pgproc");
    const seen = await withTenant(db, { companyId: other.companyId,
      userId: null }, (tx) => tx.query("SELECT 1 FROM pro_share_links"));
    expect(seen).toEqual([]);
  });

  it("parallel cases get distinct references", async () => {
    const { db } = await freshPgPair(8);
    const ctx = await makeApp({ db, trustProxyHops: 1 });
    const o = await signup(ctx.app, "pgproref");
    const rs = await Promise.all(Array.from({ length: 8 }, () =>
      call(ctx.app, o.token, o.companyId, "POST", "/v1/pro/cases",
        NEW_CASE)));
    expect(rs.map((r) => r.status)).toEqual(Array(8).fill(201));
    const refs = rs.map((r) => r.body.case.ref as string).sort();
    expect(refs).toEqual(Array.from({ length: 8 }, (_, i) =>
      `PRO-${String(i + 1).padStart(4, "0")}`));
  });

  it("40 parallel opens over two instances: exactly 30 pass", async () => {
    const { db } = await freshPgPair(10);
    const a = await makeApp({ db, trustProxyHops: 1 });
    const b = await makeApp({ db, trustProxyHops: 1 });
    const o = await signup(a.app, "pgprorate");
    const made = await call(a.app, o.token, o.companyId, "POST",
      "/v1/pro/cases", NEW_CASE);
    const path = `/v1/pro/portal/${made.body.token}`;
    const rs = await Promise.all(Array.from({ length: 40 }, (_, i) =>
      call((i % 2 === 0 ? a : b).app, null, null, "GET", path, undefined,
        xff(10 + i))));
    expect(rs.filter((r) => r.status === 200)).toHaveLength(30);
    expect(rs.filter((r) => r.status === 429)).toHaveLength(10);
  });

  it("parallel submissions on one link all land, none lost", async () => {
    const { db, admin } = await freshPgPair(8);
    const ctx = await makeApp({ db, trustProxyHops: 1 });
    const o = await signup(ctx.app, "pgprosub");
    const made = await call(ctx.app, o.token, o.companyId, "POST",
      "/v1/pro/cases", NEW_CASE);
    const path = `/v1/pro/portal/${made.body.token}/quotation`;
    const rs = await Promise.all(Array.from({ length: 5 }, (_, i) =>
      call(ctx.app, null, null, "POST", path,
        { total: `${100 + i}.00`, days: 3 }, xff(50 + i))));
    expect(rs.map((r) => r.status)).toEqual(Array(5).fill(201));
    const n = await admin.query<{ n: bigint }>(
      "SELECT count(*) AS n FROM pro_submissions");
    expect(n[0]!.n).toBe(5n);
  });
});
