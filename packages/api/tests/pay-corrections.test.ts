import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { wireCorrectionPorts } from "../src/payroll/correction-wiring";
import {
  PENDING_PORTS,
  setCorrectionPorts,
} from "../src/payroll/correction-ports";
import {
  addOwner,
  member,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Pay corrections after sign-off (spec 7a): a record apart from the run,
 * signed through the run's chain, with its consequences (rectification
 * through the port, a deduction carried into next month, a replacing
 * salary file). The run and its payslips never change.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const GHOST = "00000000-0000-4000-8000-0000000000ee";
const ENTITY = "00000000-0000-4000-8000-00000000ee01";
const month = (m: number) => ({ period: { year: 2027, month: m },
  entries: [] });

describe("pay corrections", () => {
  let ctx: Ctx;
  let s: Seeded;
  let owner2: SeedUser;
  let hr2: SeedUser;
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const sql = <T = unknown>(q: string, p: unknown[] = []) =>
    ctx.deps.db.query<T>(q, p);
  const code = (r: { body: { error: { code: string } } }) =>
    r.body.error.code;
  /** An approved run (no chain: HR prepares, a second owner approves). */
  const approvedRun = async (): Promise<string> => {
    const r = await postRun(ctx, s.hr, s, `pc-${++n}`, month(n));
    expect(r.status, r.text).toBe(201);
    const ok = await as(owner2, "POST", `/v1/pay-runs/${r.body.id}/approve`);
    expect(ok.status, ok.text).toBe(200);
    return r.body.id as string;
  };
  const lines = (...l: object[]) => ({ reason: "Overtime entered wrongly",
    lines: l });
  const owed = (emp: string, amount: string, extra: object = {}) => ({
    employeeId: emp, kind: "overtime", direction: "owed-to-person", amount,
    ...extra });
  const back = (emp: string, amount: string, extra: object = {}) => ({
    employeeId: emp, kind: "deduction", direction: "owed-back", amount,
    ...extra });
  const create = (run: string, body: unknown, who = s.hr) =>
    as(who, "POST", `/v1/pay-runs/${run}/pay-corrections`, body);
  const sign = (id: string, who = owner2) =>
    as(who, "POST", `/v1/pay-corrections/${id}/sign-off`);
  const actions = async () => (await sql<{ action: string }>(
    "SELECT action FROM audit_events WHERE company_id = $1 ORDER BY seq",
    [s.companyId])).map((r) => r.action);

  beforeAll(async () => {
    ctx = await makeApp({ mfaRecentMinutes: 15,
      start: "2028-01-05T08:00:00.000Z" });
    setCorrectionPorts(PENDING_PORTS);
    s = await seedCompany(ctx, "paycorr");
    owner2 = await addOwner(ctx, s);
    hr2 = await member(ctx, s.owner, s.companyId, "hr2.paycorr@example.com",
      "hr");
    expect((await as(s.owner, "PATCH", "/v1/company", { wps: WPS }))
      .status).toBe(200);
  });

  afterEach(() => setCorrectionPorts(PENDING_PORTS));

  it("403 matrix: only owner and HR reach any route", async () => {
    const run = await approvedRun();
    const made = await create(run, lines(owed(s.emp.report, "10.00")));
    expect(made.status, made.text).toBe(201);
    const id = made.body.id as string;
    for (const u of [s.manager, s.employee]) {
      for (const [m, p, b] of [
        ["POST", `/v1/pay-runs/${run}/pay-corrections`,
          lines(owed(s.emp.report, "10.00"))],
        ["GET", `/v1/pay-runs/${run}/pay-corrections`, undefined],
        ["GET", `/v1/pay-corrections/${id}`, undefined],
        ["POST", `/v1/pay-corrections/${id}/sign-off`, undefined],
        ["POST", `/v1/pay-corrections/${id}/decline`, undefined],
        ["POST", `/v1/pay-corrections/${id}/void`, undefined],
      ] as const) {
        const r = await as(u, m, p, b);
        expect(r.status, `${m} ${p}`).toBe(403);
      }
    }
    // Nothing was signed or changed by the refused calls.
    expect((await as(s.hr, "GET", `/v1/pay-corrections/${id}`)).body.status)
      .toBe("draft");
  });

  it("refuses a draft run, a stranger, a zero amount, no lines",
    async () => {
      const d = await postRun(ctx, s.hr, s, `pc-${++n}`, month(n));
      expect(code(await create(d.body.id, lines(owed(s.emp.report,
        "10.00"))))).toBe("RUN_NOT_APPROVED");
      const run = await approvedRun();
      const stranger = await create(run, lines(owed(GHOST, "10.00")));
      expect(stranger.status).toBe(422);
      expect(code(stranger)).toBe("PAY_CORRECTION_PERSON_NOT_IN_RUN");
      expect(stranger.body.error.detail).toEqual({ count: "1" });
      expect((await create(run, lines(owed(s.emp.report, "0.00"))))
        .status).toBe(400);
      expect((await create(run, lines())).status).toBe(400);
      expect((await create(run, { ...lines(owed(s.emp.report, "1.00")),
        extra: 1 })).status).toBe(400);
    });

  it("signs through the chain; money moves by its own records; the run " +
    "and payslips stay as they were", async () => {
    const run = await approvedRun();
    const runBefore = (await as(s.hr, "GET", `/v1/pay-runs/${run}`)).body;
    const slipsBefore = (await as(s.hr, "GET",
      `/v1/pay-runs/${run}/payslips`)).text;
    const made = await create(run, lines(
      owed(s.emp.report, "120.00"), back(s.emp.report, "20.00"),
      back(s.emp.report2, "50.00")));
    expect(made.status, made.text).toBe(201);
    expect(made.body).toMatchObject({ status: "draft",
      totalOwedToPeople: "120.00", totalOwedBack: "70.00", next: 2,
      effects: [], preparedBy: s.hr.userId, changesSalaryFile: false });
    const id = made.body.id as string;
    // The preparer, a second HR, a manager: refused; the owner signs.
    expect(code(await sign(id, s.hr))).toBe("SOD_VIOLATION");
    expect(code(await sign(id, hr2))).toBe("FORBIDDEN");
    expect(code(await sign(id, s.manager))).toBe("FORBIDDEN");
    await sql(`INSERT INTO ledger_entities (id, company_id, code, name,
        mode, fiscal_year_start_month, created_by, created_at)
      VALUES ($1, $2, 'E1', 'Entity', 'books', 1, $3, now())`,
    [ENTITY, s.companyId, s.owner.userId]);
    const done = await sign(id);
    expect(done.status, done.text).toBe(200);
    expect(done.body).toMatchObject({ status: "signed-off", next: null,
      decidedBy: owner2.userId });
    expect(done.body.effects).toEqual([
      { kind: "rectification", employeeId: s.emp.report,
        direction: "owed-to-person", amount: "100.00",
        status: "pending", reference: null },
      { kind: "deduction", employeeId: s.emp.report2,
        direction: "owed-back", amount: "50.00", status: "carried",
        reference: expect.stringMatching(/^PC[0-9a-f]{12}$/) }]
      .sort((a, b) => a.employeeId < b.employeeId ? -1 : 1));
    // The deduction is carried: an open record for the next run.
    // Sealed at rest: the database row holds no clear amount.
    const ded = await sql<{ kind: string; amount_fils: string | null;
      has_enc: boolean; status: string; id: string }>(`SELECT kind,
      amount_fils::text, amount_enc IS NOT NULL AS has_enc, status, id
      FROM pay_deductions WHERE company_id = $1 AND employee_id = $2`,
    [s.companyId, s.emp.report2]);
    expect(ded).toEqual([{ kind: "overpayment", amount_fils: null,
      has_enc: true, status: "open", id: ded[0]!.id }]);
    // Owed back to the company: its origination is queued once.
    const ev = await sql<{ event: string }>(`SELECT event FROM
      posting_events WHERE source_type = 'pay-deduction'
        AND source_id = $1`, [ded[0]!.id]);
    expect(ev).toEqual([{ event: "staff-origination" }]);
    // The run and payslips did not move.
    expect((await as(s.hr, "GET", `/v1/pay-runs/${run}`)).body)
      .toEqual(runBefore);
    expect((await as(s.hr, "GET", `/v1/pay-runs/${run}/payslips`)).text)
      .toBe(slipsBefore);
    const a = await actions();
    for (const x of ["pay-correction.created", "pay-correction.step-signed",
      "pay-correction.signed-off", "pay-deduction.created"]) {
      expect(a).toContain(x);
    }
    // Decided: it cannot be signed, declined or voided again.
    for (const p of ["sign-off", "decline", "void"]) {
      expect(code(await as(owner2, "POST",
        `/v1/pay-corrections/${id}/${p}`))).toBe("PAY_CORRECTION_NOT_DRAFT");
    }
    const list = await as(s.hr, "GET", `/v1/pay-runs/${run}/pay-corrections`);
    expect(list.body.items).toHaveLength(1);
    expect((await as(s.hr, "GET", `/v1/pay-runs/${run}/pay-corrections` +
      "?status=draft")).body.items).toEqual([]);
  });

  it("a wired Other payments port gets the rectification", async () => {
    const seen: unknown[] = [];
    setCorrectionPorts({ rectify: (_tx, _d, _c, req) => {
      seen.push(req);
      return Promise.resolve({ status: "created", reference: "OP-1" });
    } });
    const run = await approvedRun();
    const made = await create(run, lines(owed(s.emp.report, "75.50")));
    const done = await sign(made.body.id);
    expect(done.status, done.text).toBe(200);
    expect(done.body.effects).toEqual([{ kind: "rectification",
      employeeId: s.emp.report, direction: "owed-to-person",
      amount: "75.50", status: "created", reference: "OP-1" }]);
    expect(seen).toEqual([{ correctionId: made.body.id, payRunId: run,
      employeeId: s.emp.report, amountFils: 7550n,
      reason: "Overtime entered wrongly", by: owner2.userId,
      preparedBy: s.hr.userId }]);
  });

  it("the system-made rectification is prepared by the correction's " +
    "preparer, so later sign-offs are other people", async () => {
    wireCorrectionPorts();
    const run = await approvedRun();
    const made = await create(run, lines(owed(s.emp.report, "40.00")));
    const done = await sign(made.body.id);
    expect(done.status, done.text).toBe(200);
    const ref = done.body.effects[0].reference as string;
    const op = await as(s.hr, "GET", `/v1/other-payments/${ref}`);
    expect(op.status, op.text).toBe(200);
    expect(op.body).toMatchObject({ type: "rectification",
      preparedBy: s.hr.userId });
    expect(op.body.approvalChain.steps[0].signedBy).toBe(s.hr.userId);
    // The owner who signed the correction can still sign the payment.
    const signed = await as(owner2, "POST",
      `/v1/other-payments/${ref}/sign-off`);
    expect(signed.status, signed.text).toBe(200);
  });

  it("decline and void are for a draft only",
    async () => {
      const run = await approvedRun();
      const a = await create(run, lines(owed(s.emp.report, "5.00")));
      // Void: the preparer or an owner; another HR may not.
      expect(code(await as(hr2, "POST",
        `/v1/pay-corrections/${a.body.id}/void`))).toBe("FORBIDDEN");
      const v = await as(s.hr, "POST", `/v1/pay-corrections/${a.body.id}/void`);
      expect(v.body).toMatchObject({ status: "void", decidedBy: s.hr.userId });
      expect(code(await sign(a.body.id))).toBe("PAY_CORRECTION_NOT_DRAFT");
      const b = await create(run, lines(back(s.emp.report, "5.00")));
      const d = await as(owner2, "POST",
        `/v1/pay-corrections/${b.body.id}/decline`);
      expect(d.body.status).toBe("declined");
      const rows = await sql<{ c: string }>(
        `SELECT count(*)::text AS c FROM pay_deductions
         WHERE company_id = $1 AND employee_id = $2`,
      [s.companyId, s.emp.report]);
      expect(rows[0]!.c).toBe("0");
      const act = await actions();
      expect(act).toContain("pay-correction.void");
      expect(act).toContain("pay-correction.declined");
    });

  it("a line on the salary file is carried by a replacing file; a file " +
    "already with the payer refuses it", async () => {
    const run = await approvedRun();
    const f1 = await as(s.hr, "POST", `/v1/pay-runs/${run}/sif`);
    expect(f1.status, f1.text).toBe(201);
    const made = await create(run, lines(owed(s.emp.report, "40.00",
      { onFile: true })));
    expect(made.status, made.text).toBe(201);
    expect(made.body.changesSalaryFile).toBe(true);
    const done = await sign(made.body.id);
    expect(done.status, done.text).toBe(200);
    expect(done.body.effects).toEqual([{ kind: "salary-file",
      employeeId: s.emp.report, direction: "owed-to-person",
      amount: "40.00", status: "on-file", reference: null }]);
    // The next file replaces the first and carries the extra 40.00.
    const f2 = await as(s.hr, "POST", `/v1/pay-runs/${run}/sif`);
    expect(f2.status, f2.text).toBe(201);
    expect(f2.body.supersedes).toBe(f1.body.id);
    expect(BigInt(f2.body.total.replace(".", "")) -
      BigInt(f1.body.total.replace(".", ""))).toBe(4000n);
    const again = await as(s.hr, "POST", `/v1/pay-runs/${run}/sif`);
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(f2.body.id);
    const reason = await sql<{ supersede_reason: string;
      pay_corrections_applied: number }>(
      `SELECT supersede_reason, pay_corrections_applied FROM sif_files
       WHERE id = $1`, [f2.body.id]);
    expect(reason).toEqual([{ supersede_reason: "pay-corrected",
      pay_corrections_applied: 1 }]);
    // The file is given out (downloaded): a file correction is refused.
    expect((await as(s.hr, "GET", `/v1/sif-files/${f2.body.id}/download`))
      .status).toBe(200);
    const late = await create(run, lines(owed(s.emp.report, "1.00",
      { onFile: true })));
    expect(code(late)).toBe("CORRECTION_FILE_ISSUED");
    // The same money by a rectification is still allowed.
    expect((await create(run, lines(owed(s.emp.report, "1.00"))))
      .status).toBe(201);
  });

  it("the database keeps signatures and lines insert-only, in a draft",
    async () => {
      const run = await approvedRun();
      const made = await create(run, lines(owed(s.emp.report, "9.00")));
      const id = made.body.id as string;
      const tx = <T,>(q: string, p: unknown[] = []) =>
        withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
          (t) => t.query<T>(q, p));
      await expect(tx("DELETE FROM pay_correction_signoffs WHERE " +
        "correction_id = $1", [id])).rejects.toThrow(/permission denied/);
      await expect(tx("UPDATE pay_correction_lines SET kind = 'other' " +
        "WHERE correction_id = $1", [id])).rejects.toThrow(
        /permission denied/);
      await expect(tx(`INSERT INTO pay_correction_signoffs (company_id,
        correction_id, step, signed_by, signed_at) VALUES ($1, $2, 3, $3,
        now())`, [s.companyId, id, owner2.userId]))
        .rejects.toThrow(/out of order/);
      await expect(tx(`UPDATE pay_corrections SET status = 'signed-off',
        decided_by = $3, decided_at = now(), effects_enc = 'x'
        WHERE company_id = $1 AND id = $2`, [s.companyId, id,
        owner2.userId])).rejects.toThrow(/not signed through its chain/);
      expect((await sign(id)).status).toBe(200);
      await expect(tx(`INSERT INTO pay_correction_lines (id, company_id,
        correction_id, position, employee_id, kind, direction, on_file,
        body_enc) VALUES ($4, $1, $2, 9, $3, 'other', 'owed-back', false,
        'x')`, [s.companyId, id, s.emp.report,
        "00000000-0000-4000-8000-0000000000ef"]))
        .rejects.toThrow(/only into a draft/);
      await expect(tx("UPDATE pay_corrections SET status = 'void' WHERE " +
        "id = $1", [id])).rejects.toThrow(/not a draft/);
    });

  it("the last step needs a recent code; a stale session is refused",
    async () => {
      const run = await approvedRun();
      const a = await create(run, lines(owed(s.emp.report, "5.00")));
      ctx.clock.advance(60 * 60_000);
      const stale = await sign(a.body.id);
      expect(stale.status).toBe(403);
      expect(code(stale)).toBe("MFA_RECENT_REQUIRED");
      const g = await as(s.hr, "GET", `/v1/pay-corrections/${a.body.id}`);
      expect(g.body).toMatchObject({ status: "draft", next: 2 });
    });
});
