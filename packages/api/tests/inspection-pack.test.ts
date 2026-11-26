import { createHash, createPublicKey, verify } from "node:crypto";
import { VERIFY_STATEMENT } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { eventHash } from "../src/audit/canonical";
import { seedCompany, type Seeded } from "./helpers/seed";
import { ackAndApprove, seedTwoMonths, WPS } from "./helpers/seed-owner";
import { pdfText } from "./helpers/pdf-text";
import {
  call,
  callBytes,
  fakePdf,
  login,
  makeApp,
  PASSWORD,
  upload,
} from "./helpers/test-app";
import { readZip } from "./helpers/zip-read";

const ALL = ["contracts", "payslips", "wps", "audit", "attendance",
  "corrections"];
const dec = (b: Uint8Array) => new TextDecoder().decode(b);

describe("inspection pack", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let files: Map<string, Uint8Array>;
  let packId: string;
  const as = (method: string, path: string, body?: unknown,
    h: Record<string, string> = {}) => call(ctx.app, s.hr.token,
    s.companyId, method, path, body, h);
  const generate = (body: unknown, token = s.owner.token) => call(ctx.app,
    token, s.companyId, "POST", "/v1/inspection-packs", body);

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-30T08:00:00.000Z" });
    s = await seedCompany(ctx, "pack");
    const { marRunId } = await seedTwoMonths(ctx, s);
    await ackAndApprove(ctx.app, s.owner, s.companyId, marRunId);
    await as("PATCH", "/v1/company", { wps: WPS });
    await as("POST", `/v1/pay-runs/${marRunId}/sif`);
    await call(ctx.app, s.employee.token, s.companyId, "POST",
      "/v1/attendance/clock-in");
    await as("POST", `/v1/pay-runs/${marRunId}/corrections`, {
      category: "other", reason: "Pack test correction", entries: [{
        employeeId: s.emp.report, componentOverrides: [
          { code: "basic", amount: "3000.00" },
          { code: "housing", amount: "1500.00" }] }] },
    { "idempotency-key": "pack-c" });
    const f = await upload(ctx.app, s.hr.token, s.companyId, "c.pdf",
      fakePdf("contract"));
    await as("POST", "/v1/evidence", { fileId: f.id,
      category: "mohre-contract", label: "MOHRE contract",
      employeeId: s.emp.report });
  });

  it("pack_contents", async () => {
    const r = await generate({ from: "2026-02-01", to: "2026-03-31",
      parts: ALL });
    expect(r.status, r.text).toBe(201);
    packId = r.body.id;
    const z = await callBytes(ctx.app, s.owner.token, s.companyId,
      `/v1/inspection-packs/${packId}/download`);
    expect(z.headers.get("content-type")).toBe("application/zip");
    files = readZip(z.bytes);
    const paths = [...files.keys()];
    for (const p of ["README.txt", "manifest.json", "manifest.sig",
      "verification-key.pem", "contracts/contract-figures.csv",
      "payslips/register.csv", "audit/events.jsonl",
      "audit/chain-certificate.json", "attendance/attendance.csv",
      "corrections/corrections.csv", "wps/2026-03/findings.json"]) {
      expect(paths, p).toContain(p);
    }
    expect(paths.some((p) => /^contracts\/E-2-.*\.pdf$/.test(p))).toBe(true);
    expect(paths.some((p) => /^payslips\/2026-02\/E-1-.*\.pdf$/.test(p)))
      .toBe(true);
    expect(paths.some((p) => /^wps\/2026-03\/\d{25}\.SIF$/.test(p)))
      .toBe(true);
    const m = JSON.parse(dec(files.get("manifest.json")!));
    for (const e of m.files) {
      const b = files.get(e.path)!;
      expect(b.length, e.path).toBe(e.size);
      expect(createHash("sha256").update(b).digest("hex")).toBe(e.sha256);
    }
    expect(m.files.length).toBe(paths.length - 3);
  });

  it("pack_signature_verifies", () => {
    const manifest = files.get("manifest.json")!;
    const msg = `inspection-pack:v1\n${createHash("sha256")
      .update(manifest).digest("hex")}`;
    const key = createPublicKey(dec(files.get("verification-key.pem")!));
    const sig = Buffer.from(dec(files.get("manifest.sig")!).trim(), "base64");
    expect(verify(null, Buffer.from(msg), key, sig)).toBe(true);
  });

  it("pack_audit_slice_reverifies", () => {
    const cert = JSON.parse(dec(files.get("audit/chain-certificate.json")!));
    const lines = dec(files.get("audit/events.jsonl")!).trim().split("\n")
      .map((l) => JSON.parse(l));
    let prev = cert.prevHashBeforeSlice;
    for (const e of lines) prev = eventHash(prev, e);
    expect(prev).toBe(cert.lastHash);
    expect(cert.chainVerified).toBe(true);
  });

  it("pack_payslip_pdf_has_code", async () => {
    const p = [...files.keys()].find((x) => x.startsWith("payslips/2026-") &&
      x.endsWith(".pdf"))!;
    const text = (await pdfText(files.get(p)!)).text.replace(/\s+/g, " ");
    expect(text).toContain(VERIFY_STATEMENT);
  });

  it("pack_stored_as_evidence", async () => {
    const e = await as("GET", "/v1/evidence?category=inspection-pack");
    expect(e.body.items.length).toBe(1);
    const r = await as("GET", "/v1/audit-readiness");
    expect(r.body.items.find((i: any) => i.id === "inspection-pack-recent")
      .status).toBe("done");
    const d = await callBytes(ctx.app, s.hr.token, s.companyId,
      `/v1/evidence/${e.body.items[0].id}/download`);
    expect(d.headers.get("content-type")).toBe("application/zip");
  });

  it("pack_range_too_long and pack_needs_mfa", async () => {
    const r = await generate({ from: "2025-01-01", to: "2026-01-02",
      parts: ["audit"] });
    expect([r.status, r.body.error.code]).toEqual([422,
      "PACK_RANGE_TOO_LONG"]);
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const g = await generate({ from: "2026-03-01", to: "2026-03-31",
      parts: ["audit"] }, plain.body.token);
    expect(g.body.error.code).toBe("MFA_REQUIRED");
    const d = await call(ctx.app, plain.body.token, s.companyId, "GET",
      `/v1/inspection-packs/${packId}/download`);
    expect(d.body.error.code).toBe("MFA_REQUIRED");
  });

  it("pack_too_large", async () => {
    ctx.deps.packMaxBytes = 1000;
    const before = (await as("GET", "/v1/inspection-packs")).body.items
      .length;
    const r = await generate({ from: "2026-03-01", to: "2026-03-31",
      parts: ALL });
    expect([r.status, r.body.error.code]).toEqual([422, "PACK_TOO_LARGE"]);
    expect((await as("GET", "/v1/inspection-packs")).body.items.length)
      .toBe(before);
    delete ctx.deps.packMaxBytes;
  });
});
