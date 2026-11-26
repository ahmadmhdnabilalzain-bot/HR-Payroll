import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, fakePdf, makeApp, upload } from "./helpers/test-app";

describe("evidence locker", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let first: string;
  const add = (body: unknown) => call(ctx.app, s.hr.token, s.companyId,
    "POST", "/v1/evidence", body);
  const file = async (m: string) => (await upload(ctx.app, s.hr.token,
    s.companyId, `${m}.pdf`, fakePdf(m))).id as string;

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "evid");
  });

  it("add_and_supersede", async () => {
    const a = await add({ fileId: await file("lic1"),
      category: "trade-licence", label: "Trade licence 2025" });
    expect(a.status, a.text).toBe(201);
    first = a.body.id;
    const b = await add({ fileId: await file("lic2"),
      category: "trade-licence", label: "Trade licence 2026",
      supersedes: first });
    expect(b.status, b.text).toBe(201);
    const all = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/evidence?includeSuperseded=true");
    expect(all.body.items.find((x: any) => x.id === first).supersededBy)
      .toBe(b.body.id);
    const cur = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/evidence?category=trade-licence");
    expect(cur.body.items.map((x: any) => x.id)).toEqual([b.body.id]);
    const again = await add({ fileId: await file("lic3"),
      category: "trade-licence", label: "x", supersedes: first });
    expect([again.status, again.body.error.code]).toEqual([409,
      "EVIDENCE_ALREADY_SUPERSEDED"]);
    const cross = await add({ fileId: await file("lic4"),
      category: "policy", label: "x", supersedes: b.body.id });
    expect([cross.status, cross.body.error.code]).toEqual([422,
      "EVIDENCE_CATEGORY_MISMATCH"]);
  });

  it("evidence_immutable", async () => {
    await expect(ctx.deps.db.query(
      "UPDATE evidence_items SET label = 'x' WHERE id = $1", [first]))
      .rejects.toThrow(/change only to name a replacement/);
    await expect(ctx.deps.db.query(
      "DELETE FROM evidence_items WHERE id = $1", [first]))
      .rejects.toThrow(/never deleted/);
  });

  it("confirm_manual_item", async () => {
    const cur = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/evidence?category=trade-licence");
    const r = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      "/v1/audit-readiness/items/trade-licence-on-file",
      { evidenceIds: [cur.body.items[0].id] });
    expect(r.status, r.text).toBe(200);
    expect(r.body.items.find((i: any) => i.id === "trade-licence-on-file")
      .status).toBe("done");
    const bad = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      "/v1/audit-readiness/items/wps-employer-set",
      { evidenceIds: [cur.body.items[0].id] });
    expect([bad.status, bad.body.error.code]).toEqual([422,
      "ITEM_NOT_MANUAL"]);
  });

  it("file_claimed_once", async () => {
    const f = await file("once");
    expect((await add({ fileId: f, category: "policy", label: "P" }))
      .status).toBe(201);
    const r = await add({ fileId: f, category: "policy", label: "P2" });
    expect([r.status, r.body.error.code]).toEqual([409,
      "FILE_NOT_AVAILABLE"]);
  });
});
