import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { companyKeyOf, openPayload } from "../src/ledger/outbox";
import {
  APRIL,
  as,
  MARCH,
  world,
  type World,
} from "./helpers/reimb-world";
import { postRun } from "./helpers/seed";

/**
 * The pay file's life through the API (spec 10.1): issued once and
 * never twice, the send, per-person paid or returned lines (typed or
 * pasted), the statement match signed off, closed by a person who did
 * not issue the file; 'paid' queues the release (2110 to 1090) and the
 * match queues the clearing to cash, each for what was paid.
 */
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const ENTITY = "00000000-0000-4000-8000-00000000ee01";
const AT = "2026-03-01T08:00:00.000Z";

describe("pay file lifecycle", () => {
  let w: World;
  const hr = () => w.s.hr;
  const owner = () => w.s.owner;
  const o2 = () => w.o2;
  const url = (id: string, step = "") =>
    `/v1/pay-runs/${id}/file-life${step}`;
  const run = async (key: string, body: unknown, approve = true) => {
    const r = await postRun(w.ctx, hr(), w.s, key, body);
    expect(r.status, r.text).toBe(201);
    const id = r.body.id as string;
    if (approve) {
      const a = await as(w, o2(), "POST", `/v1/pay-runs/${id}/approve`);
      expect(a.status, a.text).toBe(200);
    }
    return id;
  };
  const withFile = async (key: string, body: unknown) => {
    const id = await run(key, body);
    const f = await as(w, hr(), "POST", `/v1/pay-runs/${id}/sif`);
    expect(f.status, f.text).toBe(201);
    return id;
  };
  const sent = async (id: string) => {
    const r = await as(w, hr(), "POST", `/v1/pay-runs/${id}/payment`,
      { reference: "PORTAL-1027" });
    expect(r.status, r.text).toBe(201);
    return r.body as { count: number; total: string };
  };
  const events = (event: string) => w.ctx.deps.db.query<{ id: string;
    payload_enc: string; source_id: string; prepared_by: string;
    signed_off_by: string }>(
    `SELECT id, payload_enc, source_id, prepared_by, signed_off_by
     FROM posting_events WHERE event = $1`, [event]);
  const terms = async (e: { id: string; payload_enc: string }) => {
    const key = await withTenant(w.ctx.deps.db,
      { companyId: w.s.companyId, userId: null }, (tx) =>
        companyKeyOf(tx, w.ctx.deps, w.s.companyId));
    return openPayload(key, w.s.companyId, e.id, e.payload_enc)
      .groups[0]!.terms;
  };
  const fils = (m: string) => BigInt(m.replace(".", ""));

  beforeAll(async () => {
    w = await world("filelife", undefined, "2026-08-01T08:00:00.000Z");
    await as(w, owner(), "PATCH", "/v1/company", { wps: WPS });
    await w.ctx.deps.db.query(
      `INSERT INTO ledger_entities (id, company_id, code, name, mode,
         fiscal_year_start_month, created_by, created_at)
       VALUES ($1, $2, 'E1', 'Entity', 'books', 1, $3, $4)`,
      [ENTITY, w.s.companyId, w.s.owner.userId, AT]);
  }, 120_000);

  it("the five routes refuse a manager and an employee", async () => {
    const id = "00000000-0000-4000-8000-0000000000aa";
    for (const [m, p, b] of [["GET", url(id), undefined],
      ["POST", url(id, "/issue"), {}],
      ["POST", url(id, "/result"), {}],
      ["POST", url(id, "/reconcile"), { statementDebit: "1.00" }],
      ["POST", url(id, "/close"), {}]] as const) {
      for (const u of [w.s.manager, w.s.employee]) {
        expect((await as(w, u, m, p, b)).status, `${m} ${p}`).toBe(403);
      }
      for (const u of [owner(), hr()]) {
        expect((await as(w, u, m, p, b)).status, `${m} ${p}`)
          .not.toBe(403);
      }
    }
  });

  it("a draft run, then a run with no file, cannot be issued", async () => {
    const draft = await run("fl-draft", { period: { year: 2026, month: 5 },
      entries: [] }, false);
    const a = await as(w, owner(), "POST", url(draft, "/issue"));
    expect([a.status, a.body.error.code]).toEqual([409, "RUN_NOT_APPROVED"]);
    const nofile = await run("fl-nofile", { period: { year: 2026,
      month: 6 }, entries: [] });
    const b = await as(w, owner(), "POST", url(nofile, "/issue"));
    expect([b.status, b.body.error.code]).toEqual([409, "PAYMENT_NO_FILE"]);
    const g = await as(w, owner(), "GET", url(nofile));
    expect(g.body).toMatchObject({ state: "not-issued", issued: null,
      refusedIssues: [] });
  });

  describe("a run with a returned line", () => {
    let id: string;
    let count = 0;
    beforeAll(async () => {
      id = await withFile("fl-march", MARCH);
    });

    it("the person who signed off the run does not issue the file",
      async () => {
        const r = await as(w, o2(), "POST", url(id, "/issue"));
        expect([r.status, r.body.error.code, r.body.error.detail.rule])
          .toEqual([409, "FILE_LIFE_RULE", "issuer-signed"]);
      });

    it("issues once; a second issue is refused, names the first, and " +
      "is on record", async () => {
      const ok = await as(w, owner(), "POST", url(id, "/issue"));
      expect(ok.status, ok.text).toBe(201);
      expect(ok.body).toMatchObject({ state: "issued",
        issued: { by: owner().userId }, results: null });
      const again = await as(w, hr(), "POST", url(id, "/issue"));
      expect([again.status, again.body.error.code])
        .toEqual([409, "FILE_ALREADY_ISSUED"]);
      expect(again.body.error.detail.file).toBe(ok.body.fileName);
      const g = await as(w, owner(), "GET", url(id));
      expect(g.body.refusedIssues).toEqual([expect.objectContaining(
        { by: hr().userId })]);
      const audit = await w.ctx.deps.db.query<{ action: string }>(
        `SELECT action FROM audit_events WHERE entity_id = $1
         AND action LIKE 'file-life.%'`, [id]);
      expect(audit.map((a) => a.action)).toEqual(expect.arrayContaining([
        "file-life.issued", "file-life.issue-refused"]));
    });

    it("results wait for the send, and a bad list is refused whole",
      async () => {
        const early = await as(w, hr(), "POST", url(id, "/result"), {});
        expect([early.status, early.body.error.detail.rule])
          .toEqual([409, "not-submitted"]);
        count = (await sent(id)).count;
        expect(count).toBeGreaterThan(1);
        for (const body of [{ list: "999, returned, no such line" },
          { list: "1, maybe" }, { list: "1, paid\n1, paid" },
          { marks: [{ line: 1, state: "returned" }] },
          { marks: [{ line: 1, state: "paid" }], list: "1, paid" }]) {
          const r = await as(w, hr(), "POST", url(id, "/result"), body);
          expect(r.status, JSON.stringify(body)).toBeGreaterThanOrEqual(
            400);
        }
        const none = await as(w, owner(), "GET", url(id));
        expect(none.body.results).toBeNull();
      });

    it("records a pasted list: returned lines stay owed, the rest is " +
      "released", async () => {
      const r = await as(w, hr(), "POST", url(id, "/result"),
        { list: "1, returned, account closed" });
      expect(r.status, r.text).toBe(201);
      expect(r.body.state).toBe("returned");
      expect(r.body.results).toMatchObject({ returnedCount: 1,
        paidCount: count - 1 });
      expect(r.body.results.lines[0]).toMatchObject({ line: 1,
        state: "returned", reason: "account closed" });
      expect(r.body.returnedOpen).toBe(1);
      const paid = fils(r.body.results.paid);
      const rel = await events("salary-file-release");
      const mine = rel.filter((e) => e.source_id === r.body.fileId);
      expect(paid).toBeGreaterThan(0n);
      expect(mine).toHaveLength(1);
      expect(await terms(mine[0]!)).toMatchObject({
        "release.owed": paid.toString(),
        "release.cleared": paid.toString() });
      expect(mine[0]!.prepared_by).toBe(hr().userId);
      expect(mine[0]!.signed_off_by).toBe(o2().userId);
      const twice = await as(w, hr(), "POST", url(id, "/result"), {});
      expect([twice.status, twice.body.error.detail.rule])
        .toEqual([409, "results-recorded"]);
    });

    it("the statement must equal what was paid, then queues the match",
      async () => {
        const g = await as(w, owner(), "GET", url(id));
        const paid = fils(g.body.results.paid);
        expect(paid).toBeGreaterThan(0n);
        const same = await as(w, hr(), "POST", url(id, "/reconcile"),
          { statementDebit: g.body.results.paid });
        expect([same.status, same.body.error.code])
          .toEqual([403, "SOD_VIOLATION"]);
        const bad = await as(w, owner(), "POST", url(id, "/reconcile"),
          { statementDebit: "0.01" });
        expect([bad.status, bad.body.error.detail.rule])
          .toEqual([409, "statement-differs"]);
        const ok = await as(w, owner(), "POST", url(id, "/reconcile"),
          { statementDebit: g.body.results.paid });
        expect(ok.status, ok.text).toBe(201);
        expect(ok.body.state).toBe("reconciled");
        expect(ok.body.reconciled.statement).toBe(g.body.results.paid);
        const m = (await events("statement-match")).filter((e) =>
          e.source_id === ok.body.fileId);
        expect(m).toHaveLength(1);
        expect(await terms(m[0]!)).toMatchObject({
          "release.cleared": paid.toString(),
          "release.cash": paid.toString() });
        const again = await as(w, owner(), "POST", url(id, "/reconcile"),
          { statementDebit: g.body.results.paid });
        expect([again.status, again.body.error.detail.rule])
          .toEqual([409, "already-reconciled"]);
      });

    it("will not close while a returned line has no paid rectification, " +
      "nor by the issuer", async () => {
      const byIssuer = await as(w, owner(), "POST", url(id, "/close"));
      expect([byIssuer.status, byIssuer.body.error.detail.rule])
        .toEqual([409, "closer-issued"]);
      const open = await as(w, hr(), "POST", url(id, "/close"));
      expect([open.status, open.body.error.detail.rule])
        .toEqual([409, "returned-open"]);
    });
  });

  describe("closing after the returned line is paid", () => {
    it("a paid, statement-matched rectification settles the line",
      async () => {
        const id = await withFile("fl-close-ret", {
          period: { year: 2026, month: 7 }, entries: [] });
        expect((await as(w, owner(), "POST", url(id, "/issue"))).status)
          .toBe(201);
        await sent(id);
        const r = await as(w, hr(), "POST", url(id, "/result"),
          { list: "1, returned, account closed" });
        expect(r.status, r.text).toBe(201);
        const rec = await as(w, owner(), "POST", url(id, "/reconcile"),
          { statementDebit: r.body.results.paid });
        expect(rec.status, rec.text).toBe(201);
        const line = r.body.results.lines[0];
        const early = await as(w, hr(), "POST", url(id, "/close"));
        expect(early.body.error.detail.rule).toBe("returned-open");
        // The line's person: the one the rectification is accepted for.
        const op = async (emp: string) => as(w, hr(), "POST",
          "/v1/other-payments", { type: "rectification", employeeId: emp,
            amount: line.amount, reason: "Returned line",
            rectification: { payRunId: id, kind: "rejected-line",
              returnedLine: 1 } });
        let made: Awaited<ReturnType<typeof op>> | undefined;
        for (const emp of Object.values(w.s.emp)) {
          const t = await op(emp);
          if (t.status === 201) { made = t; break; }
        }
        expect(made, "the line's person").toBeDefined();
        const pid = made!.body.id as string;
        expect((await as(w, w.o2, "POST",
          `/v1/other-payments/${pid}/sign-off`)).status).toBe(200);
        // Signed off and even paid, but not yet matched: still open.
        expect((await as(w, hr(), "POST",
          `/v1/other-payments/${pid}/payment`, { reference: "ZDB-RET-1" }))
          .status).toBe(200);
        const open = await as(w, owner(), "GET", url(id));
        expect(open.body.returnedOpen).toBe(1);
        expect((await as(w, owner(), "POST",
          `/v1/other-payments/${pid}/statement-line`, { reference:
            "ZDB-RET-1", date: "2026-08-02", amount: line.amount }))
          .status).toBe(200);
        const settled = await as(w, owner(), "GET", url(id));
        expect(settled.body.returnedOpen).toBe(0);
        const done = await as(w, hr(), "POST", url(id, "/close"));
        expect(done.status, done.text).toBe(201);
        expect(done.body.state).toBe("closed");
      });
  });

  describe("a run where every line came back", () => {
    it("reconciles with no debit and no clearing posting", async () => {
      const id = await withFile("fl-allret", { period: { year: 2026,
        month: 8 }, entries: [] });
      expect((await as(w, owner(), "POST", url(id, "/issue"))).status)
        .toBe(201);
      const n = (await sent(id)).count;
      const list = Array.from({ length: n }, (_, i) =>
        `${i + 1}, returned, account closed`).join("\n");
      const r = await as(w, hr(), "POST", url(id, "/result"), { list });
      expect(r.status, r.text).toBe(201);
      expect(r.body.results.paid).toBe("0.00");
      const before = (await events("statement-match")).length;
      const bad = await as(w, owner(), "POST", url(id, "/reconcile"),
        { statementDebit: "1.00" });
      expect([bad.status, bad.body.error.detail.rule])
        .toEqual([409, "statement-differs"]);
      const ok = await as(w, owner(), "POST", url(id, "/reconcile"),
        { statementDebit: "0.00" });
      expect(ok.status, ok.text).toBe(201);
      expect(ok.body.state).toBe("reconciled");
      expect((await events("statement-match")).length).toBe(before);
      // Every returned line is still owed: not closeable until paid.
      const shut = await as(w, hr(), "POST", url(id, "/close"));
      expect([shut.status, shut.body.error.detail.rule])
        .toEqual([409, "returned-open"]);
    });
  });

  describe("a run with every line paid", () => {
    let id: string;
    beforeAll(async () => {
      id = await withFile("fl-april", APRIL);
      expect((await as(w, owner(), "POST", url(id, "/issue")).then((r) =>
        r.status))).toBe(201);
      await sent(id);
    });

    it("records, matches, and is closed by a person who did not issue",
      async () => {
        const r = await as(w, hr(), "POST", url(id, "/result"), {});
        expect(r.status, r.text).toBe(201);
        expect(r.body).toMatchObject({ state: "paid", returnedOpen: 0 });
        expect(r.body.results.paid).toBe(r.body.total);
        const notYet = await as(w, hr(), "POST", url(id, "/close"));
        expect([notYet.status, notYet.body.error.detail.rule])
          .toEqual([409, "not-reconciled"]);
        const m = await as(w, owner(), "POST", url(id, "/reconcile"),
          { statementDebit: r.body.total });
        expect(m.status, m.text).toBe(201);
        const done = await as(w, hr(), "POST", url(id, "/close"));
        expect(done.status, done.text).toBe(201);
        expect(done.body).toMatchObject({ state: "closed",
          closed: { by: hr().userId } });
        const twice = await as(w, hr(), "POST", url(id, "/close"));
        expect([twice.status, twice.body.error.detail.rule])
          .toEqual([409, "already-closed"]);
      });
  });

  it("the audit trail and the logs carry no reference, reason or amount",
    async () => {
      const rows = await w.ctx.deps.db.query<{ action: string;
        data: unknown }>(
        `SELECT action, data FROM audit_events WHERE action LIKE
         'file-life.%'`);
      expect(rows.length).toBeGreaterThan(5);
      const text = JSON.stringify(rows) + JSON.stringify(w.ctx.logs);
      expect(text).not.toContain("account closed");
      expect(text).not.toContain("PORTAL-1027");
      expect(text).not.toMatch(/AE\d{6,}/);
    });
});
