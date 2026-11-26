import { beforeAll, describe, expect, it } from "vitest";
import { enableMfa, call, signup } from "./helpers/test-app";
import { imp, importWorld, upload, type Ctx } from "./helpers/import-world";
import type { Seeded } from "./helpers/seed";
import type { MemoryBlobStore } from "../src/storage/blob";
import { withTenant } from "../src/db/tenant";

const CSV = "Emp No,Name,Job,Nationality,Class,Joined\n" +
  "N-1,ZZMARKER Alpha,Clerk,IN,expat-full-time,2024-01-01\n" +
  "N-2,Beta Person,Clerk,IN,expat-full-time,2024-01-01\n" +
  "N-3,Gamma Person,Clerk,IN,expat-full-time,2024-01-01\n";

describe("import upload and mapping", () => {
  let ctx: Ctx;
  let s: Seeded;
  let blobs: MemoryBlobStore;
  let id: string;
  beforeAll(async () => {
    ({ ctx, s, blobs } = await importWorld("imup"));
    const r = await upload(ctx, s.hr.token, s.companyId, "employees", CSV);
    expect(r.status, r.text).toBe(201);
    id = r.body.id;
  });

  it("upload_csv_suggests", async () => {
    const r = await imp(ctx, s.hr.token, s.companyId, "GET", `/${id}`);
    expect(r.body.status).toBe("uploaded");
    expect(r.body.rowCount).toBe(3);
    expect(r.body.suggested.number).toBe(0);
    expect(r.body.format).toBe("csv");
  });

  it("upload_roles", async () => {
    for (const who of [s.manager, s.employee]) {
      const r = await upload(ctx, who.token, s.companyId, "employees", CSV);
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("FORBIDDEN");
    }
  });

  it("upload_stored_encrypted", () => {
    const key = `${s.companyId}/imports/${id}`;
    const stored = blobs.dump().get(key);
    expect(stored).toBeDefined();
    expect(Buffer.from(stored!).toString("latin1")).not.toContain(
      "ZZMARKER Alpha");
  });

  it("upload_audit_no_cells", async () => {
    const rows = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ data: unknown }>(
      `SELECT data FROM audit_events WHERE action = 'import.uploaded'`));
    expect(rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows)).not.toContain("ZZMARKER");
  });

  it("mapping_rules", async () => {
    const put = (mapping: Record<string, number>) => imp(ctx, s.hr.token,
      s.companyId, "PUT", `/${id}/mapping`, { mapping });
    const reason = async (m: Record<string, number>) =>
      (await put(m)).body.error.detail.reason;
    expect(await reason({ number: 9 })).toBe("column-out-of-range");
    expect(await reason({ number: 0, fullName: 0 }))
      .toBe("column-used-twice");
    expect(await reason({ salary: 1 })).toBe("unknown-field");
    const ok = await put({ number: 0, fullName: 1, jobTitle: 2 });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe("mapped");
    const list = await imp(ctx, s.owner.token, s.companyId, "GET", "");
    expect(list.body.items.map((b: { id: string }) => b.id)).toContain(id);
  });

  it("too large, wrong type and empty files are refused", async () => {
    const big = "a".repeat(5 * 1024 * 1024 + 1);
    const r = await upload(ctx, s.hr.token, s.companyId, "employees", big);
    expect(r.body.error.code).toBe("IMPORT_FILE_TOO_LARGE");
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a,
      0x0a]);
    const t = await upload(ctx, s.hr.token, s.companyId, "employees", png);
    expect(t.status).toBe(415);
    const e = await upload(ctx, s.hr.token, s.companyId, "employees",
      "a,b\n");
    expect(e.body.error.code).toBe("IMPORT_EMPTY");
  });

  it("import_other_company_404", async () => {
    const b = await signup(ctx.app, "imupb");
    const mfa = await enableMfa(ctx.app, ctx.clock, b);
    const r = await call(ctx.app, mfa.token, b.companyId, "GET",
      `/v1/imports/${id}`);
    expect(r.status).toBe(404);
  });
});
