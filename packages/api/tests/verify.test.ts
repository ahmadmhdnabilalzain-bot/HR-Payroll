import { VERIFY_STATEMENT } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { sealerFor } from "../src/people/employees";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { seedTwoMonths } from "./helpers/seed-owner";
import { pdfText } from "./helpers/pdf-text";
import {
  call,
  callBytes,
  login,
  makeApp,
  PASSWORD,
} from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const norm = (s: string) => s.replace(/\s+/g, " ");

describe("verifiable payslips", () => {
  let ctx: Ctx;
  let s: Seeded;
  let feb: string;
  let mar: string;
  const seeds: Uint8Array[] = [];
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const verify = (token: string) => call(ctx.app, null, null, "POST",
    "/v1/verify/payslip", { token });
  const tokenOf = (url: string) => url.split("#")[1]!;
  const slips = async () => (await as(s.hr, "GET",
    `/v1/pay-runs/${feb}/payslips`)).body.items;
  const mine = async () => (await as(s.employee, "GET", "/v1/me/payslips"))
    .body.items[0];

  beforeAll(async () => {
    ctx = await makeApp();
    const real = ctx.deps.randomBytes;
    ctx.deps.randomBytes = (n) => {
      const b = real(n);
      if (n === 32) seeds.push(b);
      return b;
    };
    s = await seedCompany(ctx, "verify");
    ({ febRunId: feb, marRunId: mar } = await seedTwoMonths(ctx, s));
  });

  it("seal_issued_on_approval", async () => {
    for (const p of await slips()) {
      expect(p.verificationUrl)
        .toMatch(/^https:\/\/verify\.example\.test#v1\./);
    }
    expect((await mine()).verificationUrl).toMatch(/#v1\./);
    const draft = (await as(s.hr, "GET", `/v1/pay-runs/${mar}/payslips`))
      .body.items;
    expect(draft.every((p: any) => p.verificationUrl === null)).toBe(true);
  });

  it("verify_genuine", async () => {
    const p = await mine();
    const r = await verify(tokenOf(p.verificationUrl));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: "genuine", gross: p.gross,
      net: p.net, employeeName: p.employeeName, period: p.period,
      statement: VERIFY_STATEMENT });
    expect(r.body.companyName).toBe("verify Trading LLC");
  });

  it("verify_failures_identical", async () => {
    const t = tokenOf((await mine()).verificationUrl);
    const parts = t.split(".");
    const sig = Buffer.from(parts[4]!, "base64url");
    sig[0] = sig[0]! ^ 1;
    const flipped = [...parts.slice(0, 4), sig.toString("base64url")]
      .join(".");
    const other = t.replace(s.companyId,
      "00000000-0000-4000-8000-00000000abcd");
    const kid = t.replace(parts[1]!, "ffffffffffffffff");
    for (const bad of ["v1.random", flipped, other, kid, "x".repeat(400)]) {
      const r = await verify(bad);
      expect(r.status, bad).toBe(200);
      expect(r.body, bad).toEqual({ status: "not-genuine" });
    }
  });

  it("verify_tampered_body_not_genuine", async () => {
    const p = (await slips()).find((x: any) =>
      x.employeeId === s.emp.outsider);
    const cipher = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, async (tx) => {
      const sealer = await sealerFor(tx, ctx.deps, s.companyId, "payslips");
      const [row] = await tx.query<{ body_enc: string }>(
        "SELECT body_enc FROM payslips WHERE id = $1", [p.id]);
      const body = JSON.parse(sealer.open("body_enc", p.id,
        row!.body_enc)!);
      body.net = "99999.99";
      return sealer.seal("body_enc", p.id, JSON.stringify(body));
    });
    // As the database superuser, past the write-once trigger (the API
    // has no update grant on the body at all).
    await ctx.deps.db.exec("ALTER TABLE payslips DISABLE TRIGGER " +
      "payslips_supersede_once");
    await ctx.deps.db.query("UPDATE payslips SET body_enc = $2 " +
      "WHERE id = $1", [p.id, cipher]);
    await ctx.deps.db.exec("ALTER TABLE payslips ENABLE TRIGGER " +
      "payslips_supersede_once");
    const r = await verify(tokenOf(p.verificationUrl));
    expect(r.body).toEqual({ status: "not-genuine" });
  });

  it("payslip_pdf_scope", async () => {
    const own = await mine();
    const pdf = await callBytes(ctx.app, s.employee.token, s.companyId,
      `/v1/payslips/${own.id}/pdf`);
    expect(pdf.status).toBe(200);
    expect(pdf.headers.get("content-type")).toBe("application/pdf");
    expect(pdf.headers.get("content-disposition"))
      .toContain("payslip-2026-02-E-2.pdf");
    expect(Buffer.from(pdf.bytes.subarray(0, 5)).toString()).toBe("%PDF-");
    const text = norm((await pdfText(pdf.bytes)).text);
    expect(text).toContain("E-2");
    expect(text).toContain(norm(VERIFY_STATEMENT));
    const colleague = (await slips()).find((x: any) =>
      x.employeeId === s.emp.report2);
    expect((await as(s.employee, "GET",
      `/v1/payslips/${colleague.id}/pdf`)).status).toBe(404);
    expect((await as(s.manager, "GET", `/v1/payslips/${own.id}/pdf`))
      .status).toBe(404);
    const draft = (await as(s.hr, "GET", `/v1/pay-runs/${mar}/payslips`))
      .body.items[0];
    const d = await as(s.hr, "GET", `/v1/payslips/${draft.id}/pdf`);
    expect([d.status, d.body.error.code]).toEqual([409,
      "PAYSLIP_NOT_APPROVED"]);
  });

  it("rotate_needs_owner_mfa", async () => {
    const hr = await as(s.hr, "POST", "/v1/verification-keys/rotate");
    expect([hr.status, hr.body.error.code]).toEqual([403, "FORBIDDEN"]);
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const r = await call(ctx.app, plain.body.token, s.companyId, "POST",
      "/v1/verification-keys/rotate");
    expect([r.status, r.body.error.code]).toEqual([403, "MFA_REQUIRED"]);
  });

  it("rotate_keeps_old_tokens", async () => {
    const t = tokenOf((await mine()).verificationUrl);
    const r = await as(s.owner, "POST", "/v1/verification-keys/rotate");
    expect(r.status, r.text).toBe(201);
    expect(r.body.status).toBe("active");
    expect((await verify(t)).body.status).toBe("genuine");
    const keys = await as(s.hr, "GET", "/v1/verification-keys");
    expect(keys.body.items.map((k: any) => k.status).sort())
      .toEqual(["active", "retired"]);
    expect(keys.body.items[0].publicKeyPem).toContain("PUBLIC KEY");
  });

  it("revoke_then_reseal", async () => {
    const old = tokenOf((await mine()).verificationUrl);
    const kid = old.split(".")[1];
    const r = await as(s.owner, "POST",
      `/v1/verification-keys/${kid}/revoke`);
    expect(r.status, r.text).toBe(200);
    expect((await as(s.owner, "POST",
      `/v1/verification-keys/${kid}/revoke`)).body.error.code)
      .toBe("KEY_ALREADY_REVOKED");
    expect((await as(s.owner, "POST",
      "/v1/verification-keys/0000000000000000/revoke")).body.error.code)
      .toBe("KEY_NOT_FOUND");
    expect((await verify(old)).body).toEqual({ status: "revoked",
      statement: VERIFY_STATEMENT });
    expect((await mine()).verificationUrl).toBeNull();
    const own = await mine();
    await callBytes(ctx.app, s.employee.token, s.companyId,
      `/v1/payslips/${own.id}/pdf`);
    const fresh = tokenOf((await mine()).verificationUrl);
    expect(fresh.split(".")[1]).not.toBe(kid);
    expect((await verify(fresh)).body.status).toBe("genuine");
  });

  it("key_material_never_stored_plain", async () => {
    expect(seeds.length).toBeGreaterThan(0);
    const keys = await ctx.deps.db.query("SELECT * FROM verification_keys");
    const audit = await ctx.deps.db.query("SELECT data FROM audit_events");
    const hay = JSON.stringify([keys, audit, ctx.logs]);
    for (const seed of seeds) {
      expect(hay).not.toContain(Buffer.from(seed).toString("base64"));
      expect(hay).not.toContain(Buffer.from(seed).toString("hex"));
    }
  });
});
