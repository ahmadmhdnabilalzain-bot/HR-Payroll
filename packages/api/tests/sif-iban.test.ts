import { ibanChecksumOk } from "@payroll/contract";
import { ibanChecksumOk as wpsChecksumOk } from "@payroll/wps";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { sealerFor } from "../src/people/employees";
import { saveBank } from "../src/people/employee-writes";
import {
  addOwner,
  march,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const ROUTING = "803320101";
const GOOD = "AE070331234567890123456";
/** Right shape, wrong check digits (the good one with two digits swapped). */
const BAD = "AE070331234567890123465";

describe("IBAN check digits", () => {
  it("the contract and the file validator agree", () => {
    const cases = [GOOD, BAD, "AE400240043520123456701",
      "AE160240043520123456701", "AE12", "ae070331234567890123456",
      "GB82WEST12345698765432", "AE07033123456789012345X"];
    for (const c of cases) {
      expect(ibanChecksumOk(c), c).toBe(wpsChecksumOk(c));
    }
    expect(ibanChecksumOk(GOOD)).toBe(true);
    expect(ibanChecksumOk(BAD)).toBe(false);
  });
});

/** A company with one approved March run; `bad` puts a wrong IBAN in. */
async function approvedRun(name: string, bad: boolean) {
  const ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
  const s = await seedCompany(ctx, name);
  const owner2 = await addOwner(ctx, s);
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  if (bad) {
    // A value that got in before the check existed (written direct).
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => saveBank(tx, ctx.deps,
      s.companyId, s.emp.report, { routingCode: ROUTING, iban: BAD }));
  }
  const runId: string = (await postRun(ctx, s.hr, s, `${name}-1`, march))
    .body.id;
  if (bad) {
    // Approval now refuses a bad account (LEDGER 24ac), so a run that
    // was approved with one before the check is seeded as the owner
    // role: draft to approved, by someone other than the creator.
    await ctx.deps.db.query(
      `UPDATE pay_runs SET status = 'approved', approved_by = $2,
         approved_at = now() WHERE id = $1`, [runId, owner2.userId]);
  } else {
    const ok = await as(owner2, "POST", `/v1/pay-runs/${runId}/approve`);
    expect(ok.status, ok.text).toBe(200);
  }
  await as(s.owner, "PATCH", "/v1/company", { wps: WPS });
  return { ctx, s, runId, as,
    sif: () => as(s.hr, "POST", `/v1/pay-runs/${runId}/sif`),
    rows: () => ctx.deps.db.query(
      "SELECT 1 FROM sif_files WHERE company_id = $1", [s.companyId]) };
}

describe("entry refuses a wrong check digit", () => {
  let w: Awaited<ReturnType<typeof approvedRun>>;
  beforeAll(async () => {
    w = await approvedRun("ibanentry", false);
  });

  it("a wrong check digit is a validation error, a right one is saved",
    async () => {
      const put = (iban: string) => w.as(w.s.owner, "PUT",
        `/v1/employees/${w.s.emp.report}/bank`,
        { routingCode: ROUTING, iban });
      const bad = await put(BAD);
      expect(bad.status, bad.text).toBe(400);
      expect(bad.body.error.code).toBe("VALIDATION_FAILED");
      expect(bad.body.error.detail.fields).toEqual(["body.iban"]);
      expect(bad.text).not.toContain(BAD);
      expect((await put(GOOD)).status).toBe(200);
    });
});

describe("a file with an IBAN error is not made", () => {
  let w: Awaited<ReturnType<typeof approvedRun>>;
  beforeAll(async () => {
    w = await approvedRun("ibanfile", true);
  });

  it("generation refuses with the finding's code and stores nothing",
    async () => {
      const r = await w.sif();
      expect(r.status, r.text).toBe(422);
      expect(r.body.error.code).toBe("SIF_GENERATION_FAILED");
      expect(r.body.error.detail.engineCode).toBe("FILE_HAS_ERRORS");
      expect(r.body.error.detail.errors).toMatchObject([
        { code: "IBAN_CHECKSUM" }]);
      expect(r.text).not.toContain(BAD);
      expect(await w.rows()).toHaveLength(0);
      const run = await w.as(w.s.hr, "GET", `/v1/pay-runs/${w.runId}`);
      expect(run.body.sifFileId).toBeNull();
    });

  it("the approved run keeps the IBAN it was approved with", async () => {
    // Fixing the employee alone never reaches an approved run: the file
    // is built from the approved snapshot. The way through is a signed-off
    // correction (account-corrections.test.ts, LEDGER 24ac).
    const put = await w.as(w.s.owner, "PUT",
      `/v1/employees/${w.s.emp.report}/bank`,
      { routingCode: ROUTING, iban: GOOD });
    expect(put.status).toBe(200);
    expect((await w.sif()).status).toBe(422);
  });
});

describe("a stored file with an error is not downloaded", () => {
  const download = (w: Awaited<ReturnType<typeof approvedRun>>, id: string) =>
    w.as(w.s.hr, "GET", `/v1/sif-files/${id}/download`);
  const noDownloadEntry = async (w: Awaited<ReturnType<typeof approvedRun>>) =>
    expect(await w.ctx.deps.db.query(
      "SELECT 1 FROM audit_events WHERE action = 'sif.downloaded'"))
      .toHaveLength(0);

  it("answers 422 for a file counted with an error", async () => {
    const w = await approvedRun("ibanstored", false);
    const made = await w.sif();
    expect(made.status, made.text).toBe(201);
    await w.ctx.deps.db.query(
      "UPDATE sif_files SET error_count = 1 WHERE company_id = $1",
      [w.s.companyId]);
    const r = await download(w, made.body.id);
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("SIF_GENERATION_FAILED");
    expect(r.headers.get("content-disposition")).toBeNull();
    await noDownloadEntry(w);
  });

  it("refuses the shape an older build stored: IBAN check as a warning",
    async () => {
      const w = await approvedRun("iballegacy", false);
      const made = await w.sif();
      expect(made.status, made.text).toBe(201);
      // As an older build wrote it: the finding is a warning, so the
      // error count is 0.
      const sealer = await withTenant(w.ctx.deps.db, { companyId:
        w.s.companyId, userId: null }, (tx) => sealerFor(tx, w.ctx.deps,
        w.s.companyId, "sif_files"));
      const findings = [{ code: "IBAN_CHECKSUM", severity: "warning",
        line: 3, field: 4, value: "(hidden)",
        message: "Account is not an IBAN that passes mod 97" }];
      // Written as the owner role: the app role may not change a file.
      await w.ctx.deps.db.query(
        "UPDATE sif_files SET findings_enc = $2, error_count = 0, " +
        "warning_count = 1 WHERE id = $1",
        [made.body.id, sealer.seal("findings_enc", made.body.id,
          JSON.stringify(findings))]);
      const r = await download(w, made.body.id);
      expect(r.status, r.text).toBe(422);
      expect(r.body.error.detail.errors).toMatchObject([
        { code: "IBAN_CHECKSUM" }]);
      await noDownloadEntry(w);
    });

  it("says in the log when the file was made on a default route",
    async () => {
      const w = await approvedRun("ibanlog", false);
      await w.sif();
      expect(w.ctx.logs).toContainEqual(expect.objectContaining({
        event: "tenant.wps-route.unset", for: "file-generation",
        companyId: w.s.companyId }));
    });
});
