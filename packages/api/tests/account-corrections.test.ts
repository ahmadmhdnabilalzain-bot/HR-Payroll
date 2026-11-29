import { describe, expect, it } from "vitest";
import { appendAudit } from "../src/audit/audit";
import { withTenant } from "../src/db/tenant";
import { saveBank } from "../src/people/employee-writes";
import { sealerFor } from "../src/people/employees";
import {
  addOwner,
  march,
  postRun,
  salaryOf,
  seedCompany,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const ROUTING = "803320101";
const GOOD2 = "AE980260001234567890123";
const GOOD3 = "AE400240043520123456701";
/** Right shape, wrong check digits. */
const BAD = "AE070331234567890123465";

type World = Awaited<ReturnType<typeof world>> & { runId: string };

/** A company with a March run and the helpers the cases below share. */
async function world(name: string) {
  const ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
  const s = await seedCompany(ctx, name);
  const owner2 = await addOwner(ctx, s);
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  await as(s.owner, "PATCH", "/v1/company", { wps: WPS });
  const q = <T>(sql: string, args: unknown[] = []) =>
    ctx.deps.db.query<T>(sql, [s.companyId, ...args]);
  const putBank = (emp: string, iban: string, who = s.hr) => as(who, "PUT",
    `/v1/employees/${emp}/bank`, { routingCode: ROUTING, iban });
  const actions = async () => (await q<{ action: string }>(
    "SELECT action FROM audit_events WHERE company_id = $1 ORDER BY seq"))
    .map((r) => r.action);
  return { ctx, s, owner2, as, q, putBank, actions,
    sif: (id: string, who = s.hr) => as(who, "POST",
      `/v1/pay-runs/${id}/sif`),
    plain: (id: string, who = s.hr) => as(who, "POST",
      `/v1/pay-runs/${id}/salary-file`),
    approve: (id: string) => as(owner2, "POST",
      `/v1/pay-runs/${id}/approve`),
    request: (id: string, who = s.owner) => as(who, "POST",
      `/v1/pay-runs/${id}/account-corrections`),
    signOff: (id: string, who = owner2) => as(who, "POST",
      `/v1/account-corrections/${id}/sign-off`),
    decline: (id: string, who = owner2) => as(who, "POST",
      `/v1/account-corrections/${id}/decline`),
    download: (id: string, kind = "sif-files") => as(s.hr, "GET",
      `/v1/${kind}/${id}/download`),
    setRoute: (route: string) => as(s.owner, "PUT",
      "/v1/company/wps-route", { route }) };
}

/** The legacy state: approved before the check, with one bad account. */
async function badIbanRun(name: string) {
  const w = await world(name);
  await withTenant(w.ctx.deps.db, { companyId: w.s.companyId,
    userId: w.s.owner.userId }, (tx) => saveBank(tx, w.ctx.deps,
    w.s.companyId, w.s.emp.report, { routingCode: ROUTING, iban: BAD }));
  const run = await postRun(w.ctx, w.s.hr, w.s, `${name}-1`, march);
  await w.ctx.deps.db.query(
    `UPDATE pay_runs SET status = 'approved', approved_by = $2,
       approved_at = now() WHERE id = $1`, [run.body.id, w.owner2.userId]);
  // The approval as an older build recorded it, so the chain holds it.
  await withTenant(w.ctx.deps.db, { companyId: w.s.companyId,
    userId: w.owner2.userId }, (tx) => appendAudit(tx, {
    companyId: w.s.companyId, at: w.ctx.deps.now().toISOString(),
    actorUserId: w.owner2.userId, action: "pay-run.approved",
    entityType: "pay-run", entityId: run.body.id,
    data: { year: 2026, month: 3 } }));
  return { ...w, runId: run.body.id as string };
}

/** Stores a file as an older build did: the failed check is a warning. */
async function storeLegacyFile(w: World): Promise<string> {
  const id = "00000000-0000-4000-8000-0000000000f9";
  const sealer = await withTenant(w.ctx.deps.db, { companyId:
    w.s.companyId, userId: null }, (tx) => sealerFor(tx, w.ctx.deps,
    w.s.companyId, "sif_files"));
  const findings = [{ code: "IBAN_CHECKSUM", severity: "warning", line: 3,
    field: 4, value: "(hidden)", message: "not an IBAN that passes" }];
  await w.ctx.deps.db.query(
    `INSERT INTO sif_files (id, company_id, pay_run_id, file_name, total,
       text_enc, findings_enc, error_count, warning_count, created_by,
       created_at, bank_drift)
     VALUES ($1, $2, $3, '0000000123456260331150000.SIF', 0, $4, $5, 0, 1,
       $6, now(), '[]')`, [id, w.s.companyId, w.runId, sealer.seal(
      "text_enc", id, "SCR,legacy\n"), sealer.seal("findings_enc", id,
      JSON.stringify(findings)), w.s.owner.userId]);
  return id;
}

const noAccounts = (...texts: string[]) => {
  for (const t of texts) {
    for (const v of [GOOD2, GOOD3, BAD]) expect(t).not.toContain(v);
  }
};

describe("approval refuses a payee with a bad account", () => {
  it("names the count, never the account; the fix is a new draft",
    async () => {
      const w = await world("apprefuse");
      await withTenant(w.ctx.deps.db, { companyId: w.s.companyId,
        userId: w.s.owner.userId }, (tx) => saveBank(tx, w.ctx.deps,
        w.s.companyId, w.s.emp.report, { routingCode: ROUTING, iban: BAD }));
      const run = await postRun(w.ctx, w.s.hr, w.s, "k1", march);
      expect(run.status, run.text).toBe(201);
      expect(run.body.payeesWithInvalidIban).toBe(1);
      const r = await w.approve(run.body.id);
      expect(r.status, r.text).toBe(422);
      expect(r.body.error.code).toBe("PAYEE_IBAN_INVALID");
      expect(r.body.error.detail).toEqual({ count: "1" });
      noAccounts(r.text);
      expect((await w.as(w.s.hr, "GET", `/v1/pay-runs/${run.body.id}`))
        .body.status).toBe("draft");
      expect(await w.actions()).not.toContain("pay-run.approved");
      // Fixing the employee changes the draft's inputs; the way on is to
      // void it and make the run again.
      expect((await w.putBank(w.s.emp.report, GOOD2)).status).toBe(200);
      const stale = await w.approve(run.body.id);
      expect(stale.body.error.code).toBe("RUN_INPUTS_CHANGED");
      await w.as(w.s.hr, "POST", `/v1/pay-runs/${run.body.id}/void`);
      const again = await postRun(w.ctx, w.s.hr, w.s, "k2", march);
      expect(again.body.payeesWithInvalidIban).toBe(0);
      const ok = await w.approve(again.body.id);
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.gross).toBe(run.body.gross);
    });
});

describe("a run approved with a bad account (the older state)", () => {
  it("is corrected by a request and a different owner's sign-off",
    async () => {
      const w = await badIbanRun("fixmissing");
      const refused = await w.sif(w.runId);
      expect(refused.body.error.detail.engineCode).toBe("FILE_HAS_ERRORS");
      // The employee is still bad, so there is nothing to ask for.
      const none = await w.request(w.runId);
      expect(none.body.error.code).toBe("CORRECTION_NOTHING_TO_FIX");

      expect((await w.putBank(w.s.emp.report, GOOD2)).status).toBe(200);
      // Still refused: the run keeps what it was approved with.
      expect((await w.sif(w.runId)).status).toBe(422);

      const req = await w.request(w.runId);
      expect(req.status, req.text).toBe(201);
      expect(req.body).toMatchObject({ status: "requested",
        payRunId: w.runId, requestedBy: w.s.owner.userId, decidedBy: null,
        employeeIds: [w.s.emp.report], stillBlockedCount: 0 });
      noAccounts(req.text);
      const again = await w.request(w.runId);
      expect(again.body.error.code).toBe("CORRECTION_PENDING");
      // Not signed off yet: still no file.
      expect((await w.sif(w.runId)).status).toBe(422);

      // HR cannot sign off. The owner who asked cannot sign off their own
      // request either; a different owner can.
      expect((await w.signOff(req.body.id, w.s.hr)).status).toBe(403);
      const sod = await w.signOff(req.body.id, w.s.owner);
      expect(sod.status, sod.text).toBe(403);
      expect(sod.body.error.code).toBe("SOD_VIOLATION");
      expect((await w.signOff(req.body.id)).status).toBe(200);
    });

  it("signing off leaves the run, its payslips and the total as they were",
    async () => {
      const w = await badIbanRun("fixtotals");
      const run = () => w.as(w.s.hr, "GET", `/v1/pay-runs/${w.runId}`);
      const slips = () => w.as(w.s.hr, "GET",
        `/v1/pay-runs/${w.runId}/payslips`);
      const before = { run: (await run()).body, slips: (await slips()).body };
      await w.putBank(w.s.emp.report, GOOD2);
      const req = await w.request(w.runId);
      const signed = await w.signOff(req.body.id);
      expect(signed.status, signed.text).toBe(200);
      expect(signed.body).toMatchObject({ status: "signed-off",
        decidedBy: w.owner2.userId });
      noAccounts(signed.text);

      const file = await w.sif(w.runId);
      expect(file.status, file.text).toBe(201);
      expect(file.body).toMatchObject({ errorCount: 0, supersedes: null,
        bankChangedSinceApproval: [] });
      noAccounts(file.text);
      const after = { run: (await run()).body, slips: (await slips()).body };
      // The approval is untouched; only the file id is new.
      expect(after.run).toEqual({ ...before.run, sifFileId: file.body.id });
      expect(after.slips).toEqual(before.slips);
      expect(file.body.total).toBe(before.run.gross);
      // The file text carries the corrected account, and only that one.
      const text = await w.download(file.body.id);
      expect(text.status, text.text).toBe(200);
      expect(text.text).toContain(GOOD2);
      expect(text.text).not.toContain(BAD);
      // A repeat returns the same file.
      const repeat = await w.sif(w.runId);
      expect(repeat.status).toBe(200);
      expect(repeat.body.id).toBe(file.body.id);
      // Nothing more to correct once a usable file exists.
      const late = await w.request(w.runId);
      expect(late.body.error.code).toBe("CORRECTION_FILE_ISSUED");
    });

  it("keeps the original approval in the audit chain", async () => {
    const w = await badIbanRun("fixaudit");
    await w.putBank(w.s.emp.report, GOOD2);
    const req = await w.request(w.runId);
    await w.signOff(req.body.id);
    await w.sif(w.runId);
    const list = await w.actions();
    for (const a of ["pay-run.created", "pay-run.approved",
      "pay-run.account-correction.requested",
      "pay-run.account-correction.signed-off", "sif.generated"]) {
      expect(list, a).toContain(a);
    }
    expect(list.indexOf("pay-run.approved")).toBeLessThan(
      list.indexOf("pay-run.account-correction.requested"));
    const verify = await w.as(w.s.hr, "GET", "/v1/audit-events/verify");
    expect(verify.body.ok).toBe(true);
    const rows = await w.q<{ data: unknown }>(
      "SELECT data FROM audit_events WHERE company_id = $1");
    noAccounts(JSON.stringify(rows));
  });

  it("a request is not signed off when the stored detail moved", async () => {
    const w = await badIbanRun("fixswap");
    await w.putBank(w.s.emp.report, GOOD2);
    const req = await w.request(w.runId);
    // Someone changes the account after the request, to another valid one.
    await w.putBank(w.s.emp.report, GOOD3);
    const r = await w.signOff(req.body.id);
    expect(r.status, r.text).toBe(409);
    expect(r.body.error.code).toBe("CORRECTION_INPUTS_CHANGED");
    noAccounts(r.text);
    const open = await w.as(w.s.hr, "GET",
      `/v1/pay-runs/${w.runId}/account-corrections`);
    expect(open.body.items[0].status).toBe("requested");
    expect((await w.sif(w.runId)).status).toBe(422);
    // Decline it and ask again with what is stored now.
    expect((await w.decline(req.body.id)).body.status).toBe("declined");
    expect((await w.decline(req.body.id)).body.error.code)
      .toBe("CORRECTION_NOT_OPEN");
    const again = await w.request(w.runId);
    expect(again.status, again.text).toBe(201);
    expect((await w.signOff(again.body.id)).status).toBe(200);
    const text = await w.download((await w.sif(w.runId)).body.id);
    expect(text.text).toContain(GOOD3);
    expect(text.text).not.toContain(GOOD2);
  });

  it("the database refuses a sign-off by the one who asked", async () => {
    const w = await badIbanRun("fixsod");
    await w.putBank(w.s.emp.report, GOOD2);
    const req = await w.request(w.runId);
    await expect(w.ctx.deps.db.query(
      `UPDATE pay_run_corrections SET status = 'signed-off',
         decided_by = requested_by, decided_at = now() WHERE id = $1`,
      [req.body.id])).rejects.toThrow();
    // A decided correction is frozen.
    await w.signOff(req.body.id);
    await expect(w.ctx.deps.db.query(
      "UPDATE pay_run_corrections SET status = 'declined' WHERE id = $1",
      [req.body.id])).rejects.toThrow();
  });
});

describe("a run approved with a bad account", () => {
  it("is corrected the same way and only by a valid new account",
    async () => {
      const w = await badIbanRun("fixbad");
      expect((await w.sif(w.runId)).body.error.detail.engineCode)
        .toBe("FILE_HAS_ERRORS");
      // The employee is still bad: nothing to ask for.
      expect((await w.request(w.runId)).body.error.code)
        .toBe("CORRECTION_NOTHING_TO_FIX");
      await w.putBank(w.s.emp.report, GOOD2);
      // The bank detail changed after approval: reported, not used yet.
      const req = await w.request(w.runId);
      expect(req.status, req.text).toBe(201);
      expect(req.body.employeeIds).toEqual([w.s.emp.report]);
      expect((await w.signOff(req.body.id)).status).toBe(200);
      const file = await w.sif(w.runId);
      expect(file.status, file.text).toBe(201);
      expect(file.body.errorCount).toBe(0);
      const text = await w.download(file.body.id);
      expect(text.text).toContain(GOOD2);
      expect(text.text).not.toContain(BAD);
      const run = await w.as(w.s.hr, "GET", `/v1/pay-runs/${w.runId}`);
      expect(run.body.sifFileId).toBe(file.body.id);
    });

  it("a stored file that cannot be given out is replaced, not kept",
    async () => {
      const w = await badIbanRun("fixlegacy");
      await w.putBank(w.s.emp.report, GOOD2);
      // A file an older build stored with the failed check as a warning.
      const legacy = await storeLegacyFile(w);
      const same = await w.sif(w.runId);
      expect(same.status, same.text).toBe(200);
      expect(same.body.id).toBe(legacy);
      expect((await w.download(legacy)).status).toBe(422);
      // Not a usable file, so a correction may be asked for.
      const req = await w.request(w.runId);
      expect(req.status, req.text).toBe(201);
      expect((await w.signOff(req.body.id)).status).toBe(200);
      const made = await w.sif(w.runId);
      expect(made.status, made.text).toBe(201);
      expect(made.body).toMatchObject({ supersedes: legacy,
        supersedesWasDownloaded: false, errorCount: 0 });
      const row = await w.q<{ supersede_reason: string }>(
        "SELECT supersede_reason FROM sif_files WHERE company_id = $1 " +
        "AND id = $2", [made.body.id]);
      expect(row[0]!.supersede_reason).toBe("account-corrected");
      const note = await w.q<{ data: Record<string, unknown> }>(
        `SELECT data FROM audit_events WHERE company_id = $1
         AND action = 'sif.superseded'`);
      expect(note[0]!.data).toMatchObject({ supersedes: legacy,
        supersedeReason: "account-corrected", wasDownloaded: false });
      const old = await w.download(legacy);
      expect(old.body.error.code).toBe("FILE_SUPERSEDED");
      expect((await w.download(made.body.id)).status).toBe(200);
    });
});

describe("the one who wrote the account decides nothing on it", () => {
  it("cannot ask for the correction", async () => {
    const w = await badIbanRun("writerask");
    expect((await w.putBank(w.s.emp.report, GOOD2, w.s.owner)).status)
      .toBe(200);
    const r = await w.request(w.runId, w.s.owner);
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("SOD_VIOLATION");
    noAccounts(r.text);
    expect(await w.q("SELECT 1 FROM pay_run_corrections " +
      "WHERE company_id = $1")).toHaveLength(0);
    // Someone else can.
    expect((await w.request(w.runId, w.s.hr)).status).toBe(201);
  });

  it("cannot sign it off", async () => {
    const w = await badIbanRun("writersign");
    await w.putBank(w.s.emp.report, GOOD2, w.owner2);
    const req = await w.request(w.runId, w.s.owner);
    expect(req.status, req.text).toBe(201);
    const r = await w.signOff(req.body.id, w.owner2);
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("SOD_VIOLATION");
    noAccounts(r.text);
    expect((await w.sif(w.runId)).status).toBe(422);
    // With two owners, the one who asked and the one who wrote leave no
    // one to sign: a third owner is needed (LEDGER 24ac, residual).
  });
});

describe("saving the same account again", () => {
  it("leaves no entry and does not take over as the writer", async () => {
    const w = await badIbanRun("samesave");
    await w.putBank(w.s.emp.report, GOOD2, w.owner2);
    const count = async () => (await w.actions())
      .filter((a) => a === "employee.bank.updated").length;
    const before = await count();
    // The same value, saved by someone else: nothing is written.
    expect((await w.putBank(w.s.emp.report, GOOD2, w.s.hr)).status)
      .toBe(200);
    expect(await count()).toBe(before);
    // owner2 is still the writer of record, so cannot sign off.
    const req = await w.request(w.runId, w.s.owner);
    expect(req.status, req.text).toBe(201);
    const r = await w.signOff(req.body.id, w.owner2);
    expect(r.body.error.code).toBe("SOD_VIOLATION");
    // A different value is a real change and is recorded.
    await w.putBank(w.s.emp.report, GOOD3, w.s.hr);
    expect(await count()).toBe(before + 1);
  });
});

describe("a correction never reaches further than a blocked payee", () => {
  it("an account that passes is not replaced by a later edit", async () => {
    const w = await world("narrow");
    const run = await postRun(w.ctx, w.s.hr, w.s, "k1", march);
    expect((await w.approve(run.body.id)).status).toBe(200);
    // Pay is redirected by editing the employee after approval.
    await w.putBank(w.s.emp.report, GOOD3);
    const r = await w.request(run.body.id);
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("CORRECTION_NOTHING_TO_FIX");
    // The file still uses the approved account and reports the drift.
    const file = await w.sif(run.body.id);
    expect(file.status, file.text).toBe(201);
    expect(file.body.bankChangedSinceApproval).toEqual([w.s.emp.report]);
    const text = await w.download(file.body.id);
    expect(text.text).not.toContain(GOOD3);
  });

  it("a run still in draft or void has no correction", async () => {
    const w = await world("notapproved");
    const run = await postRun(w.ctx, w.s.hr, w.s, "k1", march);
    expect((await w.request(run.body.id)).body.error.code)
      .toBe("RUN_NOT_APPROVED");
  });
});

describe("a new file when the route changes", () => {
  it("replaces the old file, says whether it was downloaded, and gives "
    + "out only the current one", async () => {
    const w = await world("routefile");
    const run = await postRun(w.ctx, w.s.hr, w.s, "k1", march);
    expect((await w.approve(run.body.id)).status).toBe(200);
    const sif = await w.sif(run.body.id);
    expect(sif.status, sif.text).toBe(201);
    expect((await w.download(sif.body.id)).status).toBe(200);

    // `unconfirmed` makes the same bytes: the same file stands.
    expect((await w.setRoute("unconfirmed")).status).toBe(200);
    const same = await w.sif(run.body.id);
    expect(same.status).toBe(200);
    expect(same.body.id).toBe(sif.body.id);

    // `excluded` is the other kind: the old file is not this route's.
    expect((await w.setRoute("excluded")).status).toBe(200);
    expect((await w.as(w.s.hr, "GET", `/v1/sif-files/${sif.body.id}`))
      .status).toBe(404);
    // The first file was downloaded: its replacement is made by a second
    // person, never the one who made the first (LEDGER 24bo).
    const alone = await w.plain(run.body.id);
    expect(alone.status).toBe(403);
    expect(alone.body.error.code).toBe("FILE_SECOND_PERSON_REQUIRED");
    const plain = await w.plain(run.body.id, w.owner2);
    expect(plain.status, plain.text).toBe(201);
    expect(plain.body).toMatchObject({ supersedes: sif.body.id,
      supersedesWasDownloaded: true, supersededBy: null });
    expect(plain.body.total).toBe(sif.body.total);
    expect((await w.as(w.s.hr, "GET", `/v1/pay-runs/${run.body.id}`))
      .body.sifFileId).toBe(plain.body.id);
    const repeat = await w.plain(run.body.id);
    expect(repeat.status).toBe(200);
    expect(repeat.body.id).toBe(plain.body.id);

    // Back to a computed route: the plain file is replaced in turn, and
    // the first SIF file is superseded, so it is not given out.
    expect((await w.setRoute("required")).status).toBe(200);
    const back = await w.sif(run.body.id);
    expect(back.status, back.text).toBe(201);
    expect(back.body).toMatchObject({ supersedes: plain.body.id,
      supersedesWasDownloaded: false });
    const old = await w.download(sif.body.id);
    expect(old.status, old.text).toBe(409);
    expect(old.body.error.code).toBe("FILE_SUPERSEDED");
    expect((await w.download(back.body.id)).status).toBe(200);

    const list = await w.actions();
    expect(list.filter((a) => a === "salary-file.superseded")).toHaveLength(1);
    expect(list.filter((a) => a === "sif.superseded")).toHaveLength(1);
    const audit = await w.q<{ data: { wasDownloaded?: boolean } }>(
      `SELECT data FROM audit_events WHERE company_id = $1
       AND action = 'salary-file.superseded'`);
    expect(audit[0]!.data.wasDownloaded).toBe(true);
  });

  it("the chain has one root and each file is replaced once", async () => {
    const w = await world("chain");
    const run = await postRun(w.ctx, w.s.hr, w.s, "k1", march);
    await w.approve(run.body.id);
    const sif = await w.sif(run.body.id);
    await expect(w.ctx.deps.db.query(
      `INSERT INTO sif_files (id, company_id, pay_run_id, file_name, total,
         text_enc, findings_enc, error_count, warning_count, created_by,
         created_at, bank_drift)
       SELECT gen_random_uuid(), company_id, pay_run_id, file_name, total,
         text_enc, findings_enc, 0, 0, created_by, created_at, bank_drift
       FROM sif_files WHERE id = $1`, [sif.body.id])).rejects.toThrow();
  });
});
