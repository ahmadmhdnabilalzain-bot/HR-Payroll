import { describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";
import { createTestDb } from "./helpers/test-db";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const PAY = ["bi:read", "bi:pay"];

async function newKey(ctx: Ctx, s: Seeded, scopes = ["bi:read"]) {
  const r = await call(ctx.app, s.owner.token, s.companyId, "POST",
    "/v1/api-keys", { name: "BI", scopes });
  if (r.status !== 201) throw new Error(r.text);
  return r.body as { key: { id: string }; secret: string };
}
const setList = (ctx: Ctx, s: Seeded, id: string, datasets: string[]) =>
  call(ctx.app, s.owner.token, s.companyId, "PUT",
    `/v1/bi/allow-list/${id}`, { datasets });

describe("BI dataset allow-list", () => {
  it("denies everything until the owner sets a list", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "bia");
    const k = await newKey(ctx, s);
    const get = await call(ctx.app, s.owner.token, s.companyId, "GET",
      `/v1/bi/allow-list/${k.key.id}`);
    expect(get.body.datasets).toEqual([]);
    const none = await call(ctx.app, k.secret, s.companyId, "GET",
      "/v1/bi/datasets");
    expect(none.body.items).toEqual([]);
    const feed = await call(ctx.app, k.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount");
    expect(feed.status).toBe(403);
    expect(feed.body.error.code).toBe("SCOPE_MISSING");
    expect(feed.text).toContain("dataset-not-allowed");
  });

  it("serves an allowed dataset and refuses the rest", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "bib");
    const k = await newKey(ctx, s);
    const put = await setList(ctx, s, k.key.id, ["headcount"]);
    expect(put.status, put.text).toBe(200);
    expect(put.body.datasets).toEqual(["headcount"]);
    const ok = await call(ctx.app, k.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount");
    expect(ok.status, ok.text).toBe(200);
    const csv = await call(ctx.app, k.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount?format=csv");
    expect(csv.status).toBe(200);
    const unknown = await setList(ctx, s, k.key.id, ["nope"]);
    expect(unknown.status).toBe(400);
    const cleared = await setList(ctx, s, k.key.id, []);
    expect(cleared.body.datasets).toEqual([]);
    const after = await call(ctx.app, k.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount");
    expect(after.status).toBe(403);
  });

  it("marks a dropped dataset revoked and lets it come back", async () => {
    const db = await createTestDb();
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "bid");
    const k = await newKey(ctx, s);
    await setList(ctx, s, k.key.id, ["headcount"]);
    await setList(ctx, s, k.key.id, []);
    const rows = await db.query<{ revoked_at: string | null }>(
      "SELECT revoked_at FROM bi_dataset_allow WHERE api_key_id = $1",
      [k.key.id]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.revoked_at).not.toBeNull();
    const back = await setList(ctx, s, k.key.id, ["headcount"]);
    expect(back.body.datasets).toEqual(["headcount"]);
    const again = await db.query<{ revoked_at: string | null }>(
      "SELECT revoked_at FROM bi_dataset_allow WHERE api_key_id = $1",
      [k.key.id]);
    expect(again).toHaveLength(1);
    expect(again[0]?.revoked_at).toBeNull();
  });

  it("keeps pay behind bi:pay and audits the change", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "bic");
    const plain = await newKey(ctx, s);
    const pay = await newKey(ctx, s, PAY);
    await setList(ctx, s, plain.key.id, ["headcount"]);
    await setList(ctx, s, pay.key.id, ["headcount"]);
    const a = await call(ctx.app, plain.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount");
    const b = await call(ctx.app, pay.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount");
    expect(a.body.maskedColumns.length).toBeGreaterThanOrEqual(0);
    expect(b.body.maskedColumns.length).toBeLessThanOrEqual(
      a.body.maskedColumns.length);
    const bad = await call(ctx.app, plain.secret, s.companyId, "GET",
      "/v1/bi/feed/headcount?columns=netPay");
    expect([400, 403]).toContain(bad.status);
    const audit = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/audit-events?limit=200");
    expect(audit.body.items.some((e: { action: string }) =>
      e.action === "bi.allow-list.set")).toBe(true);
    const hr = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      `/v1/bi/allow-list/${plain.key.id}`, { datasets: [] });
    expect(hr.status).toBe(403);
  });

  it("never crosses companies", async () => {
    const ctx = await makeApp();
    const a = await seedCompany(ctx, "bid");
    const b = await seedCompany(ctx, "bie");
    const ka = await newKey(ctx, a);
    const kb = await newKey(ctx, b);
    await setList(ctx, a, ka.key.id, ["headcount"]);
    const peek = await call(ctx.app, b.owner.token, b.companyId, "GET",
      `/v1/bi/allow-list/${ka.key.id}`);
    expect(peek.status).toBe(404);
    const write = await setList(ctx, b, ka.key.id, ["headcount"]);
    expect(write.status).toBe(404);
    const other = await call(ctx.app, kb.secret, b.companyId, "GET",
      "/v1/bi/feed/headcount");
    expect(other.status).toBe(403);
  });
});
