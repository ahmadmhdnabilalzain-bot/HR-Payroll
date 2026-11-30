import { beforeAll, describe, expect, it } from "vitest";
import type { MemoryBlobStore } from "../src/storage/blob";
import {
  EICAR_TEST_STRING,
  HangingTestScanner,
  NoScanner,
  runScan,
  TestMarkerScanner,
  ThrowingTestScanner,
  type UploadScanner,
} from "../src/files/scan";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, fakePdf, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");

describe("upload scanning hook (TEST ONLY scanners)", () => {
  let ctx: Ctx;
  let s: Seeded;
  const post = (name: string, bytes: Uint8Array) =>
    call(ctx.app, s.hr.token, s.companyId, "POST", "/v1/files",
      { name, contentBase64: b64(bytes) });
  const blobCount = () =>
    (ctx.deps.blobs as MemoryBlobStore).dump().size;
  const rows = async () => (await ctx.deps.db.query(
    "SELECT id FROM files WHERE company_id = $1", [s.companyId])).length;
  const use = (sc: UploadScanner | undefined) => {
    if (sc === undefined) delete ctx.deps.uploadScanner;
    else ctx.deps.uploadScanner = sc;
  };
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "scan");
  });

  it("rejects an infected file with 422 and stores nothing", async () => {
    use(new TestMarkerScanner("MARKER-XYZ"));
    const b0 = blobCount();
    const r0 = await rows();
    for (const body of [EICAR_TEST_STRING, "MARKER-XYZ"]) {
      const r = await post("secret-name.pdf",
        fakePdf(body));
      expect([r.status, r.body.error.code])
        .toEqual([422, "FILE_REJECTED_SCAN"]);
      expect(r.text).not.toContain("test-eicar");
      expect(r.text).not.toContain("test-marker");
      expect(r.text).not.toContain("EICAR");
    }
    expect(blobCount()).toBe(b0);
    expect(await rows()).toBe(r0);
    const logged = JSON.stringify(ctx.logs.filter((l) =>
      l["event"] === "file.scan"));
    expect(logged).toContain("rejected");
    expect(logged).not.toContain("secret-name");
  });

  it("stores a clean file and records the scanner label", async () => {
    use(new TestMarkerScanner());
    const r = await post("ok.pdf", fakePdf("fine"));
    expect(r.status, r.text).toBe(201);
    const [a] = await ctx.deps.db.query<{ data: unknown }>(
      `SELECT data FROM audit_events WHERE entity_id = $1
         AND action = 'file.uploaded'`, [r.body.id]);
    expect(JSON.stringify(a!.data)).toContain("test-marker");
    expect(JSON.stringify(a!.data)).not.toContain("ok.pdf");
  });

  it("fails closed when the scanner throws or hangs", async () => {
    const b0 = blobCount();
    const r0 = await rows();
    use(ThrowingTestScanner);
    const r = await post("a.pdf", fakePdf("x"));
    expect([r.status, r.body.error.code])
      .toEqual([503, "FILE_SCAN_UNAVAILABLE"]);
    expect(blobCount()).toBe(b0);
    expect(await rows()).toBe(r0);
    const e = await runScan(HangingTestScanner, fakePdf("x"),
      { mime: "application/pdf", name: "a.pdf" }, 20);
    expect(e.verdict).toBe("error");
  });

  it("is unchanged with no scanner, and says not configured", async () => {
    use(undefined);
    const r = await post("a.pdf", fakePdf(EICAR_TEST_STRING));
    expect(r.status, r.text).toBe(201);
    use(NoScanner);
    const r2 = await post("b.pdf", fakePdf("y"));
    expect(r2.status, r2.text).toBe(201);
    expect(NoScanner.configured).toBe(false);
    const [a] = await ctx.deps.db.query<{ data: unknown }>(
      `SELECT data FROM audit_events WHERE entity_id = $1
         AND action = 'file.uploaded'`, [r2.body.id]);
    expect(JSON.stringify(a!.data)).not.toContain("scanner");
  });
});
