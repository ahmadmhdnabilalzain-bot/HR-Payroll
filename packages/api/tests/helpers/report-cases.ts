import { randomUUID } from "node:crypto";
import fc from "fast-check";
import { beforeEach, describe, expect, it } from "vitest";
import type { FinanceGrant } from "@payroll/contract";
import { CASH_ACCOUNT_CODES, type PostingGroup } from "@payroll/engine";
import { postSystemJournal, reverseSystemJournal } from
  "../../src/ledger/entry";
import { prepareDraft } from "../../src/ledger/manual";
import { payloadOf, writePostingEvent, type EventPayload } from
  "../../src/ledger/outbox";
import { approvePeriodClose, requestPeriodClose } from
  "../../src/ledger/period-close";
import { runPosting } from "../../src/ledger/posting-run";
import { closeChecklist } from "../../src/ledger/reports/close";
import {
  balanceSheet,
  byDimension,
  cashView,
  generalLedger,
  profitAndLoss,
  trialBalance,
  type GlLine,
} from "../../src/ledger/reports/read";
import { openScope, type ReportScope } from "../../src/ledger/reports/scope";
import { toWire } from "../../src/ledger/reports/wire";
import { closeMonth } from "./close";
import { openControlWorld, stamp, type ControlWorld, type Person } from
  "./control-world";
import { AT, companyKey, cr, dr, L, simple } from "./journal-world";
import { HEADLINE } from "./posting-cases";
import { COMPANY_A, USER_A, type DbPair } from "./test-db";

const D1 = "00000000-0000-4000-8000-0000000000d1";
const D2 = "00000000-0000-4000-8000-0000000000d2";
const MAKER = "00000000-0000-4000-8000-0000000000a1";
const CHECKER = "00000000-0000-4000-8000-0000000000a2";
const END = "2026-03-31";
const theKey = companyKey(COMPANY_A);

/** A fresh company with a worker, two departments and readers. */
interface Rig {
  w: ControlWorld;
  svc: Person;
  reader: (...grants: FinanceGrant[]) => Promise<Person>;
  read: <T>(who: Person, fn: (s: ReportScope) => Promise<T>,
    today?: string) => Promise<T>;
  payRun: (groups: PostingGroup[]) => Promise<void>;
  post: (fils: bigint, over?: object) => Promise<{ id: string }>;
}

async function rigFor(open: () => Promise<DbPair>): Promise<Rig> {
  const w = await openControlWorld(open);
  const svc = await w.person("worker", "hr", "service");
  for (const [d, n] of [[D1, "Ops"], [D2, "Sales"]]) {
    await w.admin.query(
      `INSERT INTO departments (id, company_id, name, created_at)
       VALUES ($1, $2, $3, $4)`, [d, COMPANY_A, n, AT]);
  }
  let n = 0;
  const reader = async (...grants: FinanceGrant[]) => {
    const who = await w.person(`reader${++n}`);
    await w.give(who, ...grants);
    return who;
  };
  const read: Rig["read"] = (who, fn, today = END) =>
    who.as((tx, p) => openScope(tx, p, AT, today).then(fn));
  let runs = 0;
  const payRun = async (groups: PostingGroup[]) => {
    const id = randomUUID();
    runs += 1;
    await w.admin.query(
      `INSERT INTO pay_runs (id, company_id, year, month, status,
         idempotency_key, request_hash, input_hash, snapshot_enc, gross,
         employee_count, created_by, created_at)
       VALUES ($1, $2, 2026, 3, 'approved', $3, $4, $4, 'x', 0, 1, $5, $6)`,
      [id, COMPANY_A, `k${runs}${id}`, "0".repeat(64), MAKER, AT]);
    const payload: EventPayload = payloadOf(groups, { employees: [
      { ref: "emp-ref-0001", terms: { "net.file": "100" } }] });
    await w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, theKey, {
      companyId: COMPANY_A, entityId: w.entityId, sourceType: "pay-run",
      sourceId: id, revision: 1, event: "pay-run", entryDate: END, payload,
      preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
      newId: () => randomUUID() }));
    await w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, theKey,
      stamp(AT), COMPANY_A, w.entityId, USER_A));
  };
  const post: Rig["post"] = (fils, over = {}) => svc.as((tx, p, s) =>
    postSystemJournal(tx, p, s, simple(w.entityId, fils, over)));
  return { w, svc, reader, read, payRun, post };
}

/** A report as text, without ids and hashes (random, so they vary). */
const scrub = (x: unknown): string => JSON.stringify(toWire(x), (k, v) =>
  ["snapshot", "entityId", "journalId", "sourceId", "headHash", "key",
    "departmentId"].includes(k) ? undefined : v);

const scale = (k: bigint): PostingGroup[] => HEADLINE.map((g) => ({ ...g,
  terms: Object.fromEntries(Object.entries(g.terms).map(([t, v]) =>
    [t, v * k])) }));

/** Reports cases (slice D) on pglite and on real PostgreSQL. */
export function reportCases(open: () => Promise<DbPair>): void {
  let rig: Rig;
  beforeEach(async () => {
    rig = await rigFor(open);
  });
  const sum = async (sql: string, args: unknown[] = []) =>
    (await rig.w.admin.query<{ n: string }>(sql, args))[0]!.n;

  describe("the bank's pay run, as the reports read it", () => {
    beforeEach(async () => {
      await rig.payRun(HEADLINE);
    });

    it("the trial balance holds gross 938,680.94 and net 933,730.94",
      async () => {
        const who = await rig.reader("view-pay-cost");
        const t = await rig.read(who, (s) => trialBalance(s, {}));
        const row = (c: string) => t.rows.find((r) => r.accountCode === c)!;
        const pay = ["5010", "5020", "5030"].map((c) => row(c).debit!)
          .reduce((a, b) => a + b, 0n);
        expect(pay).toBe(93868094n);
        expect(row("2110").credit).toBe(90843094n);
        expect(row("2115").credit).toBe(2530000n);
        expect(row("2150").credit).toBe(495000n);
        // File 908,430.94 plus held 25,300.00 is the net 933,730.94.
        expect(row("2110").credit! + row("2115").credit!).toBe(93373094n);
        expect(t.totals).toMatchObject({ debit: 93868094n,
          credit: 93868094n, closing: 0n });
        expect(t.balanced).toBe(true);
        expect(t.snapshot).toMatchObject({ chainSeq: 1 });
      });

    it("the wire carries the same figures as LedgerMoney text", async () => {
      const who = await rig.reader("view-pay-cost");
      const t = await rig.read(who, (s) => trialBalance(s, {}));
      const text = JSON.stringify(toWire(t));
      for (const v of ["938680.94", "908430.94", "25300.00", "4950.00"]) {
        expect(text).toContain(v);
      }
    });

    it("the profit and loss and the departments add up to the gross",
      async () => {
        const who = await rig.reader("view-pay-cost");
        const pl = await rig.read(who, (s) => profitAndLoss(s, {}));
        expect(pl.expenses.total).toBe(93868094n);
        expect(pl.result).toBe(-93868094n);
        const d = await rig.read(who, (s) => byDimension(s,
          { dimension: "department" }));
        const by = new Map(d.rows.map((r) => [r.key, r.debit]));
        expect(by.get(D1)).toBe(80000000n);
        expect(by.get(D2)).toBe(13868094n);
        expect(d.totals.debit).toBe(93868094n);
        const only = await rig.read(who, (s) => byDimension(s,
          { dimension: "department", accountCode: "5030" }));
        expect(only.rows.map((r) => [r.key, r.debit])).toEqual([
          [D2, 3868094n]]);
        expect(only.labels).toEqual([{ key: D2, label: "Sales" }]);
      });

    it("the balance sheet balances with the result to date", async () => {
      const who = await rig.reader("view-pay-cost");
      const b = await rig.read(who, (s) => balanceSheet(s, END));
      expect(b.liabilities.total).toBe(93868094n);
      expect(b.resultToDate).toBe(-93868094n);
      expect(b.liabilitiesAndEquity).toBe(0n);
      expect(b.assets.total).toBe(0n);
      expect(b.balanced).toBe(true);
    });

    it("the general ledger drills to the journal and its running balance",
      async () => {
        const who = await rig.reader("view-pay-cost");
        const g = await rig.read(who, (s) => generalLedger(s,
          { accountCode: "5010" }));
        expect(g.lines.length).toBeGreaterThan(0);
        expect(g.lines.at(-1)!.balance).toBe(g.closing);
        const [j] = await rig.w.admin.query<{ id: string }>(
          "SELECT id FROM journals");
        expect(g.lines.every((l) => l.journalId === j!.id)).toBe(true);
        const t = await rig.read(who, (s) => trialBalance(s, {}));
        expect(g.closing).toBe(t.rows.find((r) =>
          r.accountCode === "5010")!.closing);
      });

    it("a reader without view-pay-cost sees no pay figure at all",
      async () => {
        const who = await rig.reader("prepare");
        await rig.post(7_700n);
        const all = await rig.read(who, async (s) => ({
          tb: await trialBalance(s, {}), pl: await profitAndLoss(s, {}),
          bs: await balanceSheet(s, END), cash: await cashView(s, {}),
          dim: await byDimension(s, { dimension: "department" }),
          gl: await generalLedger(s, { accountCode: "5010" }),
          gl2: await generalLedger(s, { accountCode: "2110" }),
          close: await closeChecklist(s, "2026-03") }));
        const text = scrub(all);
        for (const v of ["938680", "933730", "908430", "25300", "4950",
          "800000", "138680"]) expect(text).not.toContain(v);
        expect(all.tb.rows.find((r) => r.accountCode === null))
          .toMatchObject({ masked: true, closing: null });
        expect(all.tb.rows.find((r) => r.accountCode === "6120"))
          .toMatchObject({ debit: 7_700n });
        expect(all.tb.totals.closing).toBeNull();
        expect(all.tb.balanced).toBe(true);
        expect(all.pl.result).toBeNull();
        expect(all.gl.lines.every((l) => l.debit === null && l.masked))
          .toBe(true);
        expect(all.gl.closing).toBeNull();
      });

    it("two ledgers that differ only in pay give one reader one body",
      async () => {
        const other = await rigFor(open);
        await other.payRun(scale(3n));
        const body = async (r: Rig) => {
          await r.post(7_700n);
          const who = await r.reader("prepare");
          const x = await r.read(who, async (s) => ({
            tb: await trialBalance(s, {}), pl: await profitAndLoss(s, {}),
            bs: await balanceSheet(s, END), cash: await cashView(s, {}),
            dim: await byDimension(s, { dimension: "department" }),
            gl: await generalLedger(s, { accountCode: "5020" }),
            gl6: await generalLedger(s, { accountCode: "6120" }),
            close: await closeChecklist(s, "2026-03") }));
          return scrub(x);
        };
        // The first rig posts the pay run in beforeEach; the second here.
        expect(await body(rig)).toEqual(await body(other));
      });
  });

  describe("properties on posted lines", () => {
    const ACCOUNTS = ["6120", "6310", "1120"];
    const CREDITS = ["2010", "2020", "1090"];
    const arb = fc.array(fc.record({
      d: fc.constantFrom(...ACCOUNTS), c: fc.constantFrom(...CREDITS),
      fils: fc.integer({ min: 1, max: 5_000_000 }),
      day: fc.integer({ min: 1, max: 28 }),
      dept: fc.constantFrom(D1, D2, null) }),
    { minLength: 6, maxLength: 9 });

    it("every figure equals the sum of the posted lines, across pages",
      async () => {
        const who = await rig.reader("audit-read");
        // Each run adds journals to the same ledger, so the pages grow.
        await fc.assert(fc.asyncProperty(arb, async (rows) => {
          for (const r of rows) {
            await rig.svc.as((tx, p, s) => postSystemJournal(tx, p, s,
              simple(rig.w.entityId, BigInt(r.fils), {
                entryDate: `2026-03-${String(r.day).padStart(2, "0")}`,
                sourceId: `ev-${randomUUID()}`,
                lines: [{ ...dr(r.d, BigInt(r.fils)), departmentId: r.dept },
                  { ...cr(r.c, BigInt(r.fils)), departmentId: r.dept }] })));
          }
          const t = await rig.read(who, (s) => trialBalance(s, {}));
          const truth = await rig.w.admin.query<{ code: string; d: string;
            c: string }>(
            `SELECT account_code AS code, sum(debit)::text AS d,
               sum(credit)::text AS c FROM journal_lines GROUP BY 1`);
          for (const x of truth) {
            const row = t.rows.find((r) => r.accountCode === x.code)!;
            expect([row.debit, row.credit]).toEqual([BigInt(x.d),
              BigInt(x.c)]);
          }
          expect(t.rows).toHaveLength(truth.length);
          expect(t.totals.closing).toBe(0n);
          // Walk 6120 seven lines at a time: nothing lost, nothing twice.
          const seen: GlLine[] = [];
          let after: string | undefined;
          let pages = 0;
          do {
            const g = await rig.read(who, (s) => generalLedger(s,
              { accountCode: "6120", limit: 7, after }));
            seen.push(...g.lines);
            after = g.next ?? undefined;
            pages += 1;
          } while (after !== undefined);
          const n = await sum("SELECT count(*)::text AS n FROM "
            + "journal_lines WHERE account_code = '6120'");
          expect(seen).toHaveLength(Number(n));
          if (Number(n) > 7) expect(pages).toBeGreaterThan(1);
          expect(new Set(seen.map((l) => `${l.journalId}:${l.lineNo}`))
            .size).toBe(seen.length);
          const dates = seen.map((l) => l.postingDate);
          expect([...dates].sort()).toEqual(dates);
          const d6120 = BigInt(await sum("SELECT COALESCE(sum(debit), 0)"
            + "::text AS n FROM journal_lines WHERE account_code = '6120'"));
          expect(seen.reduce((a, l) => a + l.debit!, 0n)).toBe(d6120);
          const whole = await rig.read(who, (s) => generalLedger(s,
            { accountCode: "6120", limit: 500 }));
          expect(seen.at(-1)!.balance).toBe(whole.closing);
          const dim = await rig.read(who, (s) => byDimension(s,
            { dimension: "department", accountCode: "6120" }));
          expect(dim.totals.debit).toBe(d6120);
          // A filter by department is the sum of that department's lines.
          for (const d of [D1, D2]) {
            const f = await rig.read(who, (s) => trialBalance(s,
              { departmentId: d }));
            const want = BigInt(await sum("SELECT COALESCE(sum(debit), 0)"
              + "::text AS n FROM journal_lines WHERE department_id = $1",
            [d]));
            expect(f.totals.debit).toBe(want);
            expect(f.balanced).toBe(true);
          }
        }), { numRuns: 4, seed: 11 });
      });

    it("a department filter narrows the pay figures it holds", async () => {
      await rig.payRun(HEADLINE);
      const who = await rig.reader("view-pay-cost");
      const t = await rig.read(who, (s) => trialBalance(s,
        { departmentId: D1 }));
      const row = (c: string) => t.rows.find((r) => r.accountCode === c)!;
      expect(row("5010").debit).toBe(60000000n);
      expect(row("5020").debit).toBe(20000000n);
      // The credits sit on no department: the filter leaves them out,
      // yet the ledger itself still balances.
      expect(t.totals.debit).toBe(80000000n);
      expect(t.totals.credit).toBe(0n);
      expect(t.balanced).toBe(true);
      const pl = await rig.read(who, (s) => profitAndLoss(s,
        { departmentId: D2 }));
      expect(pl.expenses.total).toBe(13868094n);
      const g = await rig.read(who, (s) => generalLedger(s,
        { accountCode: "5010", departmentId: D1 }));
      expect(g.closing).toBe(60000000n);
      expect(g.lines.every((l) => l.departmentId === D1)).toBe(true);
    });

    it("a reversal nets every figure to zero as of a later date",
      async () => {
        const j = await rig.post(12_345n);
        await rig.svc.as((tx, p, s) => reverseSystemJournal(tx, p, s,
          j.id));
        const who = await rig.reader("audit-read");
        const t = await rig.read(who, (s) => trialBalance(s, {}));
        expect(t.rows.map((r) => r.closing)).toEqual([0n, 0n]);
        expect(t.totals).toMatchObject({ debit: 24_690n, credit: 24_690n });
        const pl = await rig.read(who, (s) => profitAndLoss(s, {}));
        expect(pl.result).toBe(0n);
      });

    it("a reversal moved on by a lock nets out only after it lands",
      async () => {
        const j = await rig.post(12_345n);
        const a = await rig.reader("close-period");
        const b = await rig.reader("close-period");
        await closeMonth(a, b, "2026-03", "soft-closed");
        const back = await rig.svc.as((tx, p, s) => reverseSystemJournal(
          tx, p, s, j.id));
        expect(back).toBeDefined();
        const who = await rig.reader("audit-read");
        const march = await rig.read(who, (s) => trialBalance(s,
          { to: END }));
        expect(march.rows.some((r) => r.closing !== 0n)).toBe(true);
        const april = await rig.read(who, (s) => trialBalance(s,
          { to: "2026-04-30" }), "2026-04-30");
        expect(april.rows.every((r) => r.closing === 0n)).toBe(true);
      });
  });

  describe("snapshot, range and reach", () => {
    it("every figure is read at one head, and it is named", async () => {
      await rig.post(100n);
      await rig.post(200n, { sourceId: "ev-2" });
      const who = await rig.reader("audit-read");
      const t = await rig.read(who, (s) => trialBalance(s, {}));
      const [h] = await rig.w.admin.query<{ seq: string; hash: string }>(
        "SELECT seq::text AS seq, hash FROM ledger_heads");
      expect(t.snapshot).toEqual({ chainSeq: Number(h!.seq),
        headHash: h!.hash, readAt: AT });
      expect(t.snapshot.chainSeq).toBe(2);
    });

    it("a window splits opening and movement; a bad range is refused",
      async () => {
        await rig.post(100n, { entryDate: "2026-03-05",
          postingDate: "2026-03-05" });
        await rig.post(200n, { entryDate: "2026-03-20", sourceId: "ev-2" });
        const who = await rig.reader("audit-read");
        const t = await rig.read(who, (s) => trialBalance(s,
          { from: "2026-03-10", to: END }));
        const r = t.rows.find((x) => x.accountCode === "6120")!;
        expect([r.opening, r.debit, r.closing]).toEqual([100n, 200n,
          300n]);
        await expect(rig.read(who, (s) => trialBalance(s,
          { from: END, to: "2026-03-01" }))).rejects.toMatchObject({
          code: "REPORT_RANGE" });
        await expect(rig.read(who, (s) => generalLedger(s,
          { accountCode: "9999" }))).rejects.toMatchObject({
          code: "ACCOUNT_NOT_FOUND" });
      });

    it("the cash view reads the cash and clearing accounts", async () => {
      expect(CASH_ACCOUNT_CODES).toContain("1090");
      await rig.post(5_000n, { lines: [dr("6310", 5_000n),
        cr("1090", 5_000n)] });
      const who = await rig.reader("audit-read");
      const c = await rig.read(who, (s) => cashView(s, {}));
      expect(c.accounts.map((a) => [a.accountCode, a.outflow,
        a.closing])).toEqual([["1090", 5_000n, -5_000n]]);
      expect(c.months).toEqual([{ period: "2026-03", inflow: 0n,
        outflow: 5_000n, net: -5_000n }]);
    });

  });

  describe("the close checklist", () => {
    const item = (r: Awaited<ReturnType<typeof closeChecklist>>,
      id: string) => r.items.find((i) => i.id === id)!;

    it("counts what is open and says what it cannot count", async () => {
      const who = await rig.reader("audit-read", "prepare",
        "close-period");
      const first = await rig.read(who, (s) => closeChecklist(s, "2026-03"));
      expect(item(first, "unposted-events")).toMatchObject({ count: 0,
        status: "ok" });
      expect(item(first, "statement-lines")).toMatchObject({ count: null,
        status: "unavailable" });
      expect(item(first, "month-end-journals").status).toBe("unavailable");
      expect(first.vat.status).toBe("not-applicable");
      expect(first.periodStatus).toBe("open");
      // An approved event waiting for the posting run.
      const id = randomUUID();
      await rig.w.admin.query(
        `INSERT INTO pay_runs (id, company_id, year, month, status,
           idempotency_key, request_hash, input_hash, snapshot_enc, gross,
           employee_count, created_by, created_at)
         VALUES ($1, $2, 2026, 3, 'approved', $3, $4, $4, 'x', 0, 1, $5,
           $6)`, [id, COMPANY_A, `k-${id}`, "0".repeat(64), MAKER, AT]);
      await rig.w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx,
        theKey, { companyId: COMPANY_A, entityId: rig.w.entityId,
          sourceType: "pay-run", sourceId: id, revision: 1,
          event: "pay-run", entryDate: END, payload: payloadOf(HEADLINE),
          preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
          newId: () => randomUUID() }));
      const waiting = await rig.read(who, (s) => closeChecklist(s,
        "2026-03"));
      expect(item(waiting, "unposted-events")).toMatchObject({ count: 1,
        status: "attention" });
      await rig.w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, theKey,
        stamp(AT), COMPANY_A, rig.w.entityId, USER_A));
      const done = await rig.read(who, (s) => closeChecklist(s,
        "2026-03"));
      expect(item(done, "unposted-events").count).toBe(0);
    });

    it("an event that cannot post is an open exception", async () => {
      await rig.w.admin.query(
        "UPDATE ledger_accounts SET active = false WHERE code = '5020'");
      await rig.payRun(HEADLINE);
      const who = await rig.reader("audit-read");
      const r = await rig.read(who, (s) => closeChecklist(s, "2026-03"));
      expect(item(r, "posting-exceptions")).toMatchObject({ count: 1,
        status: "attention" });
      expect(item(r, "unposted-events").count).toBe(1);
    });

    it("a waiting draft and a waiting close are counted", async () => {
      const maker = await rig.reader("prepare", "close-period");
      await maker.as((tx, p, s) => prepareDraft(tx, p, s, { kind: "entry",
        journal: { entityId: rig.w.entityId, series: "GJ",
          entryDate: "2026-03-10", sourceType: "manual-adj",
          sourceId: "adj-1", lines: [dr("6120", 100n), cr("2010", 100n)] } }
      ));
      await maker.as((tx, p, s) => requestPeriodClose(tx, p, s, "2026-03",
        "soft-closed", companyKey(p.companyId)));
      const r = await rig.read(maker, (s) => closeChecklist(s, "2026-03"));
      expect(item(r, "waiting-drafts").count).toBe(1);
      expect(item(r, "waiting-closes").count).toBe(1);
      expect(item(r, "waiting-closes").blocks).toBe(false);
    });

    it("a blocking clearing account on the wrong side blocks, or is "
      + "hidden when pay decides it", async () => {
      await rig.w.admin.query(
        "UPDATE ledger_accounts SET wrong_side = 'block-close' "
        + "WHERE code = '1090'");
      await rig.post(900n, { lines: [dr("1090", 900n), cr("2010", 900n)] });
      const holder = await rig.reader("view-pay-cost");
      const r = await rig.read(holder, (s) => closeChecklist(s,
        "2026-03"));
      expect(item(r, "clearing-wrong-side")).toMatchObject({ count: 1,
        status: "attention", blocks: true });
      await rig.post(500n, { sourceId: "ev-pay", lines: [dr("1090", 500n),
        cr("5010", 500n)] });
      const other = await rig.reader("audit-read");
      const hidden = await rig.read(other, (s) => closeChecklist(s,
        "2026-03"));
      expect(item(hidden, "clearing-wrong-side")).toMatchObject({
        count: null, status: "unavailable", blocks: false });
    });

    describe("a close reads the checklist (LEDGER 24bq)", () => {
      const blocked = (id: string) => new RegExp(`CLOSE_BLOCKED.*${id}`);

      it("is refused while an event waits to be booked, at the ask and at "
        + "the sign-off", async () => {
        const [a, b] = [await rig.reader("close-period"),
          await rig.reader("close-period")];
        const id = randomUUID();
        await rig.w.admin.query(
          `INSERT INTO pay_runs (id, company_id, year, month, status,
             idempotency_key, request_hash, input_hash, snapshot_enc,
             gross, employee_count, created_by, created_at)
           VALUES ($1, $2, 2026, 3, 'approved', $3, $4, $4, 'x', 0, 1, $5,
             $6)`, [id, COMPANY_A, `k-${id}`, "0".repeat(64), MAKER, AT]);
        // Asked while clean, then an event arrives before the sign-off.
        const req = await a.as((tx, p, s) => requestPeriodClose(tx, p, s,
          "2026-03", "soft-closed", companyKey(p.companyId)));
        await rig.w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx,
          theKey, { companyId: COMPANY_A, entityId: rig.w.entityId,
            sourceType: "pay-run", sourceId: id, revision: 1,
            event: "pay-run", entryDate: END, payload: payloadOf(HEADLINE),
            preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
            newId: () => randomUUID() }));
        await expect(b.as((tx, p, s) => approvePeriodClose(tx, p, s, req,
          companyKey(p.companyId)), { mfa: true }))
          .rejects.toThrow(blocked("unposted-events 1"));
        await expect(a.as((tx, p, s) => requestPeriodClose(tx, p, s,
          "2026-03", "soft-closed", companyKey(p.companyId))))
          .rejects.toThrow(blocked("unposted-events 1"));
        // Posted, the same sign-off goes through.
        await rig.w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, theKey,
          stamp(AT), COMPANY_A, rig.w.entityId, USER_A));
        await b.as((tx, p, s) => approvePeriodClose(tx, p, s, req,
          companyKey(p.companyId)), { mfa: true });
      });

      it("is refused for an event that could not post", async () => {
        await rig.w.admin.query(
          "UPDATE ledger_accounts SET active = false WHERE code = '5020'");
        await rig.payRun(HEADLINE);
        const a = await rig.reader("close-period");
        await expect(a.as((tx, p, s) => requestPeriodClose(tx, p, s,
          "2026-03", "soft-closed", companyKey(p.companyId))))
          .rejects.toThrow(blocked("posting-exceptions 1"));
      });

      it("sees a hidden clearing balance even without view-pay-cost",
        async () => {
          await rig.w.admin.query(
            "UPDATE ledger_accounts SET wrong_side = 'block-close' "
            + "WHERE code = '1090'");
          await rig.post(900n, { lines: [dr("1090", 900n),
            cr("5010", 900n)] });
          const a = await rig.reader("close-period");
          await expect(a.as((tx, p, s) => requestPeriodClose(tx, p, s,
            "2026-03", "soft-closed", companyKey(p.companyId))))
            .rejects.toThrow(blocked("clearing-wrong-side 1"));
        });

      it("is refused when a provision account differs from the books",
        async () => {
          await rig.post(700n, { lines: [dr("5210", 700n),
            cr("2210", 700n)] });
          const a = await rig.reader("close-period");
          const err = await a.as((tx, p, s) => requestPeriodClose(tx, p,
            s, "2026-03", "soft-closed", companyKey(p.companyId)))
            .catch((e: Error) => e);
          expect(String(err)).toMatch(blocked("provision-tie-out 1"));
          expect(String(err)).not.toMatch(/700/);
        });

      it("lets a clean month through, soft then closed", async () => {
        const a = await rig.reader("close-period");
        const b = await rig.reader("close-period");
        await closeMonth(a, b, "2026-03", "soft-closed");
        await closeMonth(a, b, "2026-03", "closed");
      });
    });

    it("a tax-coded line is counted for the VAT state, never filed",
      async () => {
        await rig.post(1_050n, { lines: [
          { ...dr("6120", 1_000n), taxCode: "SR", vatAmount: L(50n) },
          dr("1120", 50n), cr("2010", 1_050n)] });
        const who = await rig.reader("audit-read");
        const r = await rig.read(who, (s) => closeChecklist(s, "2026-03"));
        expect(r.vat).toMatchObject({ status: "not-applicable",
          lineCount: 1 });
        const text = JSON.stringify(r).toLowerCase();
        for (const w2 of ["compliant", "filing-ready", "ready to close"]) {
          expect(text).not.toContain(w2);
        }
      });
  });
}
