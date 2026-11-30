import { beforeAll, describe, expect, it } from "vitest";
import {
  BUILTIN_RULES,
  clearingRules,
  evaluateRule,
  otherPayRules,
} from "@payroll/engine";
import { withTenant } from "../src/db/tenant";
import { openPayload, inputOf } from "../src/ledger/outbox";
import { createRectification } from "../src/otherpay/create";
import { returnedLineOf } from "../src/otherpay/returned-line";
import { loadPayment, toWire } from "../src/otherpay/store";
import {
  addOwner,
  member,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

/**
 * Other payments (LEDGER 24ba): NOT A PAYROLL. Its own chain (a
 * different person at each step, a recent code on the last), its own
 * payment record and statement check, its own journals, and no trace
 * in a pay run, its totals or its file.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const AT = "2026-03-01T08:00:00.000Z";
const ENT = "00000000-0000-4000-8000-0000000000e7";
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const TWO = [{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];
const THREE = [{ who: "hr", mfaStepUp: false },
  { who: "finance", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }];

describe("other payments", () => {
  let ctx: Ctx;
  let s: Seeded;
  let owner2: SeedUser;
  let hr2: SeedUser;
  let runId = "";
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const sql = <T = unknown>(q: string, p: unknown[] = []) =>
    ctx.deps.db.query<T>(q, p);
  const code = (r: { body: { error: { code: string } } }) =>
    r.body.error.code;
  const make = async (over: Record<string, unknown> = {}) => {
    const r = await as(s.hr, "POST", "/v1/other-payments", {
      type: "bonus", employeeId: s.emp.report, amount: "2500.00",
      reason: `Project bonus ${++n}`, ...over });
    expect(r.status, r.text).toBe(201);
    return r.body;
  };
  const signAll = async (id: string) => {
    const r = await as(owner2, "POST", `/v1/other-payments/${id}/sign-off`);
    expect(r.status, r.text).toBe(200);
    return r.body;
  };

  beforeAll(async () => {
    ctx = await makeApp({ mfaRecentMinutes: 15,
      start: "2028-01-05T08:00:00.000Z" });
    s = await seedCompany(ctx, "otherpay");
    owner2 = await addOwner(ctx, s);
    hr2 = await member(ctx, s.owner, s.companyId,
      "hr2.otherpay@example.com", "hr");
    // An approved run with an issued file: what a rectification names.
    expect((await as(s.owner, "PATCH", "/v1/company", { wps: WPS }))
      .status).toBe(200);
    const run = await postRun(ctx, s.hr, s, "op-run-1",
      { period: { year: 2027, month: 1 }, entries: [] });
    expect(run.status, run.text).toBe(201);
    runId = run.body.id;
    expect((await as(owner2, "POST", `/v1/pay-runs/${runId}/approve`))
      .status).toBe(200);
    expect((await as(s.hr, "POST", `/v1/pay-runs/${runId}/sif`)).status)
      .toBe(201);
    // Issued, sent, and the institution returned lines 1 and 2.
    expect((await as(s.owner, "POST",
      `/v1/pay-runs/${runId}/file-life/issue`)).status).toBe(201);
    expect((await as(s.hr, "POST", `/v1/pay-runs/${runId}/payment`,
      { reference: "PORTAL-OP-1" })).status).toBe(201);
    const res = await as(s.hr, "POST",
      `/v1/pay-runs/${runId}/file-life/result`,
      { list: "1, returned, account closed\n2, returned, account closed" });
    expect(res.status, res.text).toBe(201);
  });
  /** The recorded result of a file line: its own fils and person. */
  const lineFacts = async (line: number) => {
    const f = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.hr.userId }, (tx) => returnedLineOf(tx, ctx.deps,
      s.companyId, runId, line));
    expect(f, `line ${line}`).not.toBeNull();
    expect(f!.employeeId).not.toBeNull();
    return f!;
  };
  const money = (f: bigint) => `${f / 100n}.${String(f % 100n)
    .padStart(2, "0")}`;

  it("owner and HR only: a manager and an employee are refused",
    async () => {
      for (const u of [s.manager, s.employee]) {
        for (const [m, p] of [["GET", "/v1/other-payments"],
          ["GET", "/v1/other-payment-chain"]]) {
          expect(code(await as(u, m!, p!))).toBe("FORBIDDEN");
        }
        expect((await as(u, "POST", "/v1/other-payments", {})).status)
          .toBe(403);
      }
    });

  it("only the owner, with a recent code, sets the chain", async () => {
    const g = await as(s.hr, "GET", "/v1/other-payment-chain");
    expect(g.body).toMatchObject({ configured: false, version: 0 });
    for (const u of [s.hr, s.manager]) {
      expect(code(await as(u, "PUT", "/v1/other-payment-chain",
        { steps: TWO }))).toBe("FORBIDDEN");
    }
    const bad = (steps: unknown) => as(s.owner, "PUT",
      "/v1/other-payment-chain", { steps });
    expect(code(await bad([TWO[0], { who: "owner",
      mfaStepUp: false }]))).toBe("VALIDATION_FAILED");
    expect(code(await bad([TWO[1], TWO[0]]))).toBe("VALIDATION_FAILED");
    // A finance step with no ledger entity could never be signed.
    expect(code(await bad(THREE))).toBe("VALIDATION_FAILED");
    const ok = await bad(TWO);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ configured: true, version: 1 });
    // Its own record: the pay run's chain is untouched.
    expect((await as(s.hr, "GET", "/v1/pay-run-chain")).body.configured)
      .toBe(false);
    expect((await as(s.owner, "GET", "/v1/audit-events")).body.items
      .some((e: { action: string }) =>
        e.action === "other-payment-chain.updated")).toBe(true);
  });

  it("a payment is made as a draft, labelled Not a payroll", async () => {
    const before = await as(s.hr, "GET", "/v1/pay-runs");
    const runsBefore = await sql<{ n: string }>(
      "SELECT count(*)::text AS n FROM pay_runs WHERE company_id = $1",
      [s.companyId]);
    const p = await make();
    expect(p).toMatchObject({ notAPayroll: true, label: "Not a payroll",
      type: "bonus", amount: "2500.00", currency: "AED", status: "draft",
      foreign: null, rectification: null, preparedBy: s.hr.userId });
    expect(p.approvalChain).toMatchObject({ version: 1, next: 2 });
    expect(p.approvalChain.steps[0].signedBy).toBe(s.hr.userId);
    const list = await as(s.owner, "GET", "/v1/other-payments");
    expect(list.body.items.map((x: { id: string }) => x.id))
      .toContain(p.id);
    expect((await as(s.hr, "GET", `/v1/other-payments/${p.id}`)).body.id)
      .toBe(p.id);
    // Never a pay run: no row there, and the run list is as it was.
    const after = await as(s.hr, "GET", "/v1/pay-runs");
    expect(after.body).toEqual(before.body);
    const runsAfter = await sql<{ n: string }>(
      "SELECT count(*)::text AS n FROM pay_runs WHERE company_id = $1",
      [s.companyId]);
    expect(runsAfter[0]!.n).toBe(runsBefore[0]!.n);
    // The amount is sealed, not in the clear.
    const [row] = await sql<{ body_enc: string }>(
      "SELECT body_enc FROM other_payments WHERE id = $1", [p.id]);
    expect(row!.body_enc).not.toContain("250000");
  });

  it("refuses bad input by name", async () => {
    const post = (b: unknown) => as(s.hr, "POST", "/v1/other-payments", b);
    const base = { type: "bonus", employeeId: s.emp.report,
      amount: "10.00", reason: "A reason" };
    expect((await post({ ...base, amount: undefined })).status).toBe(400);
    expect((await post({ ...base, foreign: { currency: "USD",
      original: "1.00", rate: "3.6725" } })).status).toBe(400);
    expect((await post({ ...base, foreign: undefined,
      amount: "0.00" })).status).toBe(400);
    expect((await post({ ...base, type: "rectification" })).status)
      .toBe(400);
    expect((await post({ ...base, rectification: { payRunId: runId,
      kind: "pay-error" } })).status).toBe(400);
    expect((await post({ ...base, foreign: { currency: "AED",
      original: "1.00", rate: "1" }, amount: undefined })).status)
      .toBe(400);
    expect(code(await post({ ...base, employeeId:
      "00000000-0000-4000-8000-0000000000aa" }))).toBe("NOT_FOUND");
  });

  it("separation of duties: a different person at each step, the last " +
    "with a recent code", async () => {
    const p = await make();
    const id = p.id as string;
    const sign = (u: SeedUser) => as(u, "POST",
      `/v1/other-payments/${id}/sign-off`);
    expect(code(await sign(s.hr))).toBe("SOD_VIOLATION");
    expect(code(await sign(hr2))).toBe("FORBIDDEN");
    const plain = await login(ctx.app, owner2.email, PASSWORD);
    expect(code(await call(ctx.app, plain.body.token, s.companyId, "POST",
      `/v1/other-payments/${id}/sign-off`))).toBe("MFA_REQUIRED");
    const done = await signAll(id);
    expect(done).toMatchObject({ status: "signed-off",
      signedOffBy: owner2.userId });
    expect(done.approvalChain.next).toBeNull();
    expect(code(await sign(owner2))).toBe("OTHER_PAY_NOT_DRAFT");
    // Once signed off it can no longer be voided or declined.
    expect(code(await as(s.hr, "POST",
      `/v1/other-payments/${id}/void`))).toBe("OTHER_PAY_NOT_DRAFT");
    expect(code(await as(owner2, "POST",
      `/v1/other-payments/${id}/decline`, { reason: "Too late" })))
      .toBe("OTHER_PAY_NOT_DRAFT");
  });

  it("decline is terminal and takes the step's own seat", async () => {
    const p = await make();
    const id = p.id as string;
    expect(code(await as(s.hr, "POST", `/v1/other-payments/${id}/decline`,
      { reason: "Not mine to decline" }))).toBe("SOD_VIOLATION");
    expect(code(await as(hr2, "POST", `/v1/other-payments/${id}/decline`,
      { reason: "Wrong seat here" }))).toBe("FORBIDDEN");
    expect((await as(owner2, "POST", `/v1/other-payments/${id}/decline`,
      { reason: "x" })).status).toBe(400);
    const d = await as(owner2, "POST", `/v1/other-payments/${id}/decline`,
      { reason: "Outside the bonus policy" });
    expect(d.status, d.text).toBe(200);
    expect(d.body).toMatchObject({ status: "declined",
      declined: { by: owner2.userId, reason: "Outside the bonus policy" } });
    expect(code(await as(owner2, "POST",
      `/v1/other-payments/${id}/sign-off`))).toBe("OTHER_PAY_NOT_DRAFT");
  });

  it("void works only while it is a draft", async () => {
    const p = await make();
    const v = await as(s.hr, "POST", `/v1/other-payments/${p.id}/void`);
    expect(v.status, v.text).toBe(200);
    expect(v.body).toMatchObject({ status: "void",
      voided: { by: s.hr.userId } });
    expect(code(await as(s.hr, "POST",
      `/v1/other-payments/${p.id}/void`))).toBe("OTHER_PAY_NOT_DRAFT");
    expect(code(await as(owner2, "POST",
      `/v1/other-payments/${p.id}/sign-off`))).toBe("OTHER_PAY_NOT_DRAFT");
  });

  it("foreign currency: converted once, all three kept", async () => {
    const p = await make({ amount: undefined, foreign: {
      currency: "USD", original: "33.33", rate: "3.6725" } });
    // 3333 x 3.6725 = 12240.1425 fils: one rounding, to 122.40 AED.
    expect(p).toMatchObject({ amount: "122.40", currency: "AED",
      foreign: { currency: "USD", original: "33.33", rate: "3.6725" } });
    const [row] = await sql<{ currency: string; fx_rate: string;
      body_enc: string }>("SELECT currency, fx_rate, body_enc FROM " +
      "other_payments WHERE id = $1", [p.id]);
    expect(row).toMatchObject({ currency: "USD", fx_rate: "3.6725" });
    expect(row!.body_enc).not.toContain("3333");
    const bad = await as(s.hr, "POST", "/v1/other-payments", {
      type: "bonus", employeeId: s.emp.report, reason: "Bad rate",
      foreign: { currency: "USD", original: "10.00", rate: "0" } });
    expect(code(bad)).toBe("OTHER_PAY_RATE_INVALID");
  });

  it("amounts are masked for a reader without pay", async () => {
    const p = await make({ amount: undefined, foreign: {
      currency: "EUR", original: "40.00", rate: "4.0100" } });
    const masked = await withTenant(ctx.deps.db,
      { companyId: s.companyId, userId: null }, async (tx) => {
        const row = (await loadPayment(tx, s.companyId, p.id))!;
        return toWire(tx, ctx.deps, s.companyId, [row], false);
      });
    expect(masked[0]).toMatchObject({ amount: null, notAPayroll: true,
      foreign: { currency: "EUR", original: null, rate: "4.0100" } });
    expect(JSON.stringify(masked)).not.toContain("160.40");
  });

  it("payment record, statement check and the file", async () => {
    const p = await make({ amount: "1000.00" });
    const id = p.id as string;
    const pay = (reference: string) => as(s.hr, "POST",
      `/v1/other-payments/${id}/payment`, { reference });
    const stmt = (b: Record<string, unknown>) => as(s.owner, "POST",
      `/v1/other-payments/${id}/statement-line`,
      { reference: "ZDB-777001", date: "2028-01-07", amount: "1000.00",
        ...b });
    expect(code(await pay("ZDB-777001"))).toBe("OTHER_PAY_NOT_SIGNED_OFF");
    expect(code(await as(s.hr, "GET", `/v1/other-payments/${id}/file`)))
      .toBe("OTHER_PAY_NOT_SIGNED_OFF");
    expect(code(await stmt({}))).toBe("OTHER_PAY_NOT_PAID");
    await signAll(id);
    const file = await as(s.hr, "GET", `/v1/other-payments/${id}/file`);
    expect(file.status, file.text).toBe(200);
    expect(file.text).toContain("Not a payroll");
    expect(file.text).toContain("1000.00");
    const paid = await pay("ZDB-777001");
    expect(paid.status, paid.text).toBe(200);
    expect(paid.body).toMatchObject({ status: "paid", payment: {
      reference: "ZDB-777001", paidBy: s.hr.userId } });
    expect(code(await pay("ZDB-OTHER"))).toBe("OTHER_PAY_ALREADY_PAID");
    for (const bad of [{ amount: "1000.01" }, { direction: "credit" },
      { reference: "ZDB-000000" }]) {
      expect(code(await stmt(bad))).toBe("OTHER_PAY_STATEMENT_MISMATCH");
    }
    const ok = await stmt({});
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.statementMatch).toMatchObject({
      statementReference: "ZDB-777001", statementDate: "2028-01-07",
      matchedBy: s.owner.userId });
    expect(code(await stmt({}))).toBe("OTHER_PAY_ALREADY_MATCHED");
    const audit = (await as(s.owner, "GET", "/v1/audit-events")).body.items
      .map((e: { action: string }) => e.action);
    for (const a of ["other-payment.created", "other-payment.signed-off",
      "other-payment.paid", "other-payment.statement-matched",
      "other-payment.file-downloaded", "other-payment.declined",
      "other-payment.voided"]) {
      expect(audit, a).toContain(a);
    }
  });

  it("a rectification names an approved run, a person on it and, for a " +
    "returned line, its file line, its person and its own amount",
  async () => {
    const l1 = await lineFacts(1);
    const own = l1.employeeId!;
    const amt = money(l1.fils);
    const post = (b: Record<string, unknown>) => as(s.hr, "POST",
      "/v1/other-payments", { type: "rectification", employeeId: own,
        amount: amt, reason: "Line came back", ...b });
    const draft = await postRun(ctx, s.hr, s, "op-run-2",
      { period: { year: 2027, month: 2 }, entries: [] });
    expect(code(await post({ rectification: { payRunId: draft.body.id,
      kind: "pay-error" } }))).toBe("OTHER_PAY_RUN_NOT_APPROVED");
    const r = { payRunId: runId, kind: "rejected-line", returnedLine: 1 };
    // No free figure: not the line's amount, typed either way.
    expect(code(await post({ amount: money(l1.fils + 1n),
      rectification: r }))).toBe("OTHER_PAY_LINE_AMOUNT");
    expect(code(await post({ rectification: { ...r,
      returnedAmount: money(l1.fils + 1n) } })))
      .toBe("OTHER_PAY_LINE_AMOUNT");
    // A line the file does not have, or that was not returned.
    expect(code(await post({ rectification: { ...r, returnedLine: 999 } })))
      .toBe("VALIDATION_FAILED");
    expect(code(await post({ rectification: { ...r, returnedLine: 3 } })))
      .toBe("VALIDATION_FAILED");
    // Another person's line.
    const other = Object.values(s.emp).find((e) => e !== own)!;
    expect(code(await post({ employeeId: other, rectification: r })))
      .toBe("VALIDATION_FAILED");
    // A pay error names no file line.
    expect(code(await post({ rectification: { payRunId: runId,
      kind: "pay-error", returnedLine: 1 } }))).toBe("VALIDATION_FAILED");
    const ok = await post({ rectification: { ...r, returnedAmount: amt } });
    expect(ok.status, ok.text).toBe(201);
    expect(ok.body).toMatchObject({ type: "rectification",
      rectification: { payRunId: runId, kind: "rejected-line",
        returnedLine: 1, returnedAmount: amt } });
    // One live rectification for a returned line; a void frees it.
    expect(code(await post({ rectification: r })))
      .toBe("OTHER_PAY_LINE_TAKEN");
    await as(s.hr, "POST", `/v1/other-payments/${ok.body.id}/void`);
    expect((await post({ rectification: r })).status).toBe(201);
    // A pay error needs no line, and a free figure.
    const err = await post({ amount: "300.00", rectification: {
      payRunId: runId, kind: "pay-error" } });
    expect(err.status, err.text).toBe(201);
  });

  it("separation of duties on the payment and its statement check",
    async () => {
      const p = await make({ amount: "90.00" });
      const id = p.id as string;
      await signAll(id);
      const pay = (u: SeedUser) => as(u, "POST",
        `/v1/other-payments/${id}/payment`, { reference: "ZDB-SOD-1" });
      const stmt = (u: SeedUser) => as(u, "POST",
        `/v1/other-payments/${id}/statement-line`, { reference:
          "ZDB-SOD-1", date: "2028-01-07", amount: "90.00" });
      // owner2 gave the last signature: not the one to record it.
      expect(code(await pay(owner2))).toBe("SOD_VIOLATION");
      expect((await pay(s.hr)).status).toBe(200);
      // The recorder does not read the statement.
      expect(code(await stmt(s.hr))).toBe("SOD_VIOLATION");
      expect((await stmt(s.owner)).status).toBe(200);
    });

  it("createRectification (for the pay-correction records)", async () => {
    const id = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.hr.userId }, (tx) => createRectification(tx, ctx.deps,
      s.companyId, { employeeId: s.emp.report2, amountFils: 12_345n,
        reason: "Short paid in the run", payRunId: runId,
        kind: "pay-error", preparedBy: s.hr.userId }));
    const g = await as(s.hr, "GET", `/v1/other-payments/${id}`);
    expect(g.body).toMatchObject({ type: "rectification", amount: "123.45",
      status: "draft", rectification: { kind: "pay-error" } });
    expect(g.body.approvalChain.steps[0].signedBy).toBe(s.hr.userId);
  });

  it("the database refuses what the handlers would", async () => {
    const p = await make();
    const id = p.id as string;
    const tx = <T,>(f: (q: typeof sql) => Promise<T>) =>
      withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
        (t) => f((q, a = []) => t.query(q, a)));
    const ins = (step: number, user: string) => tx((q) => q(
      `INSERT INTO other_payment_signoffs (company_id, other_payment_id,
         step, signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
      [s.companyId, id, step, user, AT]));
    await expect(ins(3, owner2.userId)).rejects.toThrow(/out of order/);
    await expect(ins(2, s.hr.userId)).rejects.toThrow(/duplicate|unique/);
    await expect(tx((q) => q(`UPDATE other_payments SET
      status = 'signed-off', signed_off_by = $3, signed_off_at = $4
      WHERE company_id = $1 AND id = $2`,
    [s.companyId, id, owner2.userId, AT])))
      .rejects.toThrow(/not signed through its chain/);
    await expect(tx((q) => q(`UPDATE other_payments SET status = 'paid'
      WHERE company_id = $1 AND id = $2`, [s.companyId, id])))
      .rejects.toThrow(/cannot move/);
    // The body, the chain and the signatures never change.
    await expect(tx((q) => q("UPDATE other_payments SET body_enc = 'x' " +
      "WHERE id = $1", [id]))).rejects.toThrow(/permission denied/);
    await expect(tx((q) => q("UPDATE other_payments SET chain = '[]'::" +
      "jsonb WHERE id = $1", [id]))).rejects.toThrow(/permission denied/);
    await expect(tx((q) => q("DELETE FROM other_payment_signoffs WHERE " +
      "other_payment_id = $1", [id]))).rejects.toThrow(/permission denied/);
    await expect(tx((q) => q("DELETE FROM other_payments WHERE id = $1",
      [id]))).rejects.toThrow(/permission denied/);
    // No payment record or statement match before their turn.
    await expect(tx((q) => q(`INSERT INTO other_payment_payments
      (company_id, other_payment_id, reference, paid_by, paid_at)
      VALUES ($1, $2, 'REF-1', $3, $4)`, [s.companyId, id, owner2.userId,
      AT]))).rejects.toThrow(/only once it is signed off/);
    await expect(tx((q) => q(`INSERT INTO other_payment_statement_matches
      (company_id, other_payment_id, statement_reference, statement_date,
       matched_by, matched_at) VALUES ($1, $2, 'REF-1', '2028-01-07', $3,
       $4)`, [s.companyId, id, owner2.userId, AT])))
      .rejects.toThrow(/only to a paid payment/);
  });

  it("queues its own journals, which balance, and none for a run",
    async () => {
      await sql(`INSERT INTO ledger_entities (id, company_id, code, name,
        mode, fiscal_year_start_month, created_by, created_at)
        VALUES ($1, $2, 'MAIN', 'Main', 'sub-ledger', 1, $3, $4)`,
      [ENT, s.companyId, s.owner.userId, AT]);
      const events = async (src: string) => {
        const rows = await sql<{ id: string; event: string; entry_date:
          string; payload_enc: string; source_type: string }>(
          `SELECT id, event, entry_date::text AS entry_date, payload_enc,
             source_type FROM posting_events WHERE company_id = $1
             AND source_id = $2 ORDER BY created_at, source_type`,
        [s.companyId, src]);
        const [c] = await sql<{ dek_wrapped: string }>(
          "SELECT dek_wrapped FROM companies WHERE id = $1",
          [s.companyId]);
        const key = ctx.deps.keyring.companyKey(c!.dek_wrapped,
          s.companyId);
        return rows.map((r) => ({ ...r, input: inputOf(r.event as never,
          openPayload(key, s.companyId, r.id, r.payload_enc)) }));
      };
      const rules = [...BUILTIN_RULES, ...clearingRules("sub-ledger"),
        ...otherPayRules];
      const total = (e: { event: string; input: never }) => {
        const rule = rules.find((r) => r.event === e.event)!;
        const r = evaluateRule(rule, e.input);
        expect(r.ok, e.event).toBe(true);
        return r.ok ? r.total : -1n;
      };
      // A bonus: accrual on the final sign-off, release on payment,
      // the statement match on the match; none of them a pay-run entry.
      const p = await make({ amount: "800.00" });
      const id = p.id as string;
      expect(await events(id)).toEqual([]);
      await signAll(id);
      await as(s.hr, "POST", `/v1/other-payments/${id}/payment`,
        { reference: "ZDB-900001" });
      await as(s.owner, "POST", `/v1/other-payments/${id}/statement-line`,
        { reference: "ZDB-900001", date: "2028-01-08", amount: "800.00" });
      const ev = await events(id);
      expect(ev.map((e) => e.event)).toEqual(["other-payment",
        "other-payment-release", "statement-match"]);
      expect(ev.map((e) => total(e as never))).toEqual([80_000n, 80_000n,
        80_000n]);
      expect(ev.some((e) => e.source_type === "pay-run")).toBe(false);
      // A returned line is never expensed twice: no accrual, only the
      // release (2110 cleared to 1090) and the statement match.
      const l2 = await lineFacts(2);
      const r = await as(s.hr, "POST", "/v1/other-payments", {
        type: "rectification", employeeId: l2.employeeId,
        amount: money(l2.fils), reason: "Returned line",
        rectification: { payRunId: runId, kind: "rejected-line",
          returnedLine: 2 } });
      expect(r.status, r.text).toBe(201);
      await signAll(r.body.id);
      expect((await events(r.body.id)).map((e) => e.event)).toEqual([]);
      await as(s.hr, "POST", `/v1/other-payments/${r.body.id}/payment`,
        { reference: "ZDB-900002" });
      expect((await events(r.body.id)).map((e) => e.event))
        .toEqual(["other-payment-release"]);
      // A settlement is expensed like the rest (no link to a booked
      // final settlement, so it never clears 2110 on its own).
      const st = await make({ type: "settlement", amount: "60.00" });
      await signAll(st.id);
      expect((await events(st.id)).map((e) => e.event))
        .toEqual(["other-payment"]);
      // And the pay run's own entries are the pay run's alone.
      const runEvents = await sql<{ event: string }>(
        `SELECT event FROM posting_events WHERE company_id = $1
         AND source_id = $2`, [s.companyId, runId]);
      expect(runEvents.every((e) => e.event === "pay-run" ||
        e.event === "final-settlement")).toBe(true);
    });

  it("a stale session cannot give the last signature", async () => {
    const p = await make();
    ctx.clock.advance(60 * 60_000);
    const stale = await as(owner2, "POST",
      `/v1/other-payments/${p.id}/sign-off`);
    expect(stale.text).toContain("MFA_RECENT_REQUIRED");
    const rows = await sql<{ c: string }>(
      "SELECT count(*)::text AS c FROM other_payment_signoffs " +
      "WHERE other_payment_id = $1", [p.id]);
    expect(rows[0]!.c).toBe("1");
    const set = await as(s.owner, "PUT", "/v1/other-payment-chain",
      { steps: TWO });
    expect(code(set)).toBe("MFA_RECENT_REQUIRED");
  });
});
