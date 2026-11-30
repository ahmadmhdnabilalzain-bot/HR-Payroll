import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { withTenant } from "../../src/db/tenant";
import {
  matchClaimsStatementLine,
  repayClaimsViaFile,
} from "../../src/ledger/expense-claim-clearing";
import { MIGRATIONS_DIR } from "../../src/db/migrate";
import { ledgerSetup, type LedgerWorld } from "./conformance-ledger";
import { claimOf, MARCH, as, world, type World } from "./reimb-world";
import { postRun } from "./seed";
import type { DbPair } from "./test-db";

/**
 * Expense claims in the API ledger (LEDGER 24bn), end to end through
 * the approval spine, the outbox, the posting worker, the pay file's
 * clearing and the statement match. One body for pglite and for real
 * PostgreSQL (the runtime role: grants and RLS as deployed).
 */
const code = (c: string) => expect.objectContaining({ code: c });

export function expenseLedgerCases(open: () => Promise<DbPair>): void {
  let w: World;
  let admin: DbPair["admin"];
  let led: LedgerWorld;
  const co = () => w.s.companyId;
  const owner = () => w.s.owner;
  const q = () => `entityId=${led.entity}`;
  const sql = <T = Record<string, string>>(text: string, p: unknown[] = []) =>
    admin.query<T>(text, p);
  const run = async () => {
    const r = await as(w, owner(), "POST", `/v1/ledger/posting/run?${q()}`);
    expect(r.status, r.text).toBe(200);
    return r.body as { posted: number; exceptions: { code: string }[] };
  };
  const lines = (claimId: string, sourceType = "expense-claim") => sql<{
    account_code: string; debit: string; credit: string }>(
    `SELECT l.account_code, l.debit::text AS debit, l.credit::text AS credit
     FROM journal_lines l JOIN journals j ON j.company_id = l.company_id
       AND j.id = l.journal_id
     WHERE j.source_type = $1 AND j.source_id = $2 AND j.reverses_id IS NULL
     ORDER BY l.line_no`, [sourceType, claimId]);
  const net = async (account: string) => BigInt((await sql<{ n: string }>(
    `SELECT (COALESCE(sum(debit), 0) - COALESCE(sum(credit), 0))::text
       AS n FROM journal_lines WHERE account_code = $1`, [account]))[0]!.n);
  const deps = () => ({ ...w.ctx.deps, now: () => w.ctx.clock.now });
  const tx = <T>(fn: (t: Parameters<Parameters<typeof withTenant>[2]>[0])
    => Promise<T>) => withTenant(w.ctx.deps.db, { companyId: co(),
    userId: owner().userId }, fn);
  const at = () => w.ctx.clock.now.toISOString();

  beforeEach(async () => {
    const pair = await open();
    admin = pair.admin;
    w = await world("xl", pair.db);
    led = await ledgerSetup(w.ctx.deps.db, co(), owner().userId,
      w.o2.userId);
    const pin = await as(w, owner(), "POST",
      `/v1/ledger/posting-worker?${q()}`, {});
    expect(pin.status, pin.text).toBe(201);
  });

  describe("a claim signed off", () => {
    it("queues one event and posts the demo's journal", async () => {
      const id = await claimOf(w, "105.00", "5.00");
      const [ev] = await sql<{ n: string; event: string }>(
        `SELECT count(*)::text AS n, max(event) AS event FROM posting_events
         WHERE source_type = 'expense-claim' AND source_id = $1`, [id]);
      expect(ev).toMatchObject({ n: "1", event: "expense-claim" });
      expect((await run()).exceptions).toEqual([]);
      // Net to the category's account, the VAT entered to 1415, the
      // whole claim owed on 2130: the web ledger's journal, exactly.
      expect((await lines(id)).map((l) => [l.account_code, l.debit,
        l.credit])).toEqual([["6640", "10000", "0"], ["1415", "500", "0"],
        ["2130", "0", "10500"]]);
      const [j] = await sql<{ series: string; origin: string;
        rule_id: string }>(`SELECT series, origin, rule_id FROM journals
        WHERE source_id = $1`, [id]);
      expect(j).toEqual({ series: "EX", origin: "system",
        rule_id: "expense-claim" });
    });

    it("posts no VAT line when none was entered", async () => {
      const id = await claimOf(w, "40.00");
      await run();
      expect((await lines(id)).map((l) => l.account_code))
        .toEqual(["6640", "2130"]);
    });

    it("is idempotent: the same claim is queued and posted once",
      async () => {
        const id = await claimOf(w, "20.00");
        await run();
        const again = await run();
        expect(again.posted).toBe(0);
        await tx((t) => import("../../src/ledger/expense-claim-posting")
          .then((m) => m.queueExpenseClaimPosting(t, deps(), co(), id,
            w.s.manager.userId, at())));
        const [n] = await sql<{ n: string }>(
          `SELECT count(*)::text AS n FROM posting_events
           WHERE source_id = $1`, [id]);
        expect(n!.n).toBe("1");
        expect(await net("2130")).toBe(-2000n);
      });

    it("posts nothing for a claim signed off while finance has no entity",
      async () => {
        await sql(`UPDATE ledger_entities SET active = false`);
        const id = await claimOf(w, "10.00");
        await sql(`UPDATE ledger_entities SET active = true`);
        const [n] = await sql<{ n: string }>(
          `SELECT count(*)::text AS n FROM posting_events
           WHERE source_id = $1`, [id]);
        expect(n!.n).toBe("0");
        expect((await run()).posted).toBe(0);
      });
  });

  describe("per-group accounts", () => {
    const put = (user: () => World["s"]["owner"], group: string,
      account: string | null) => as(w, user(), "PUT",
      `/v1/ledger/expense-groups/${group}`,
      { entityId: led.entity, account });

    it("lists the seven groups, each category on the map's account",
      async () => {
        const r = await as(w, owner(), "GET",
          `/v1/ledger/expense-groups?${q()}`);
        expect(r.status, r.text).toBe(200);
        expect(r.body.items.map((g: { code: string }) => g.code)).toEqual(
          ["travel", "vehicle", "hospitality", "office-it", "people-costs",
            "government", "other"]);
        const travel = r.body.items[0];
        expect(travel.account).toBeNull();
        expect(travel.categories.map((c: { code: string; account: string }) =>
          [c.code, c.account])).toEqual([["flights", "6610"],
          ["hotel", "6620"], ["taxi", "6630"], ["per-diem", "6650"],
          ["meals", "6640"]]);
      });

    it("moves later claims to the group's account, never earlier ones",
      async () => {
        const before = await claimOf(w, "50.00");
        const set = await put(owner, "travel", "6690");
        expect(set.status, set.text).toBe(200);
        expect(set.body).toMatchObject({ code: "travel", account: "6690",
          setBy: owner().userId });
        const after = await claimOf(w, "70.00");
        await run();
        expect((await lines(before))[0]!.account_code).toBe("6640");
        expect((await lines(after))[0]!.account_code).toBe("6690");
        const audit = await sql<{ data: { expenseGroup: string;
          fromAccountCode: string; toAccountCode: string } }>(
          `SELECT data FROM audit_events
           WHERE action = 'ledger.expense-group-account-set'`);
        expect(audit.map((a) => a.data)).toEqual([{ expenseGroup: "travel",
          fromAccountCode: "none", toAccountCode: "6690" }]);
      });

    it("puts a group back on the map with null", async () => {
      await put(owner, "travel", "6690");
      const back = await put(owner, "travel", null);
      expect(back.status, back.text).toBe(200);
      expect(back.body.account).toBeNull();
      expect(back.body.categories.find((c: { code: string }) =>
        c.code === "meals").account).toBe("6640");
    });

    it("refuses an account that cannot take claims, by name", async () => {
      for (const bad of ["2130", "5010", "9999"]) {
        const r = await put(owner, "travel", bad);
        expect(r.status, bad).toBe(422);
        expect(r.body.error.code).toBe("EXPENSE_GROUP_ACCOUNT");
      }
      expect((await put(owner, "no-such-group", "6690")).status).toBe(422);
    });

    it("needs the manage-coa grant", async () => {
      const r = await put(() => w.o2, "travel", "6690");
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("GRANT_REQUIRED");
    });
  });

  describe("a closed account", () => {
    it("holds the claim as an exception, never a guessed account",
      async () => {
        await sql(`UPDATE ledger_accounts SET active = false
          WHERE code = '6640'`);
        const id = await claimOf(w, "10.00");
        const r = await run();
        expect(r.exceptions).toEqual([code("ACCOUNT_NOT_OPEN")]);
        expect(await lines(id)).toEqual([]);
        await sql(`UPDATE ledger_accounts SET active = true
          WHERE code = '6640'`);
        expect((await run()).exceptions).toEqual([]);
        expect((await lines(id)).length).toBe(2);
      });
  });

  describe("a claim voided", () => {
    it("reverses its journal and leaves 2130 at nothing", async () => {
      const id = await claimOf(w, "105.00", "5.00");
      await run();
      expect(await net("2130")).toBe(-10500n);
      const x = await as(w, w.s.hr, "POST", `/v1/expense-claims/${id}/cancel`,
        { note: "paid by the company card" });
      expect(x.status, x.text).toBe(200);
      const r = await run();
      expect(r.exceptions).toEqual([]);
      expect(await net("2130")).toBe(0n);
      expect(await net("1415")).toBe(0n);
      expect(await net("6640")).toBe(0n);
      const [rev] = await sql<{ n: string }>(
        `SELECT count(*)::text AS n FROM journals
         WHERE source_id = $1 AND reverses_id IS NOT NULL`, [id]);
      expect(rev!.n).toBe("1");
      const again = await run();
      expect(again.posted).toBe(0);
      const state = await as(w, owner(), "GET",
        `/v1/ledger/expense-claims?${q()}`);
      expect(state.body.items).toEqual([expect.objectContaining({
        claimId: id, state: "voided" })]);
    });

    it("waits when the claim's own entry has not posted", async () => {
      await sql(`UPDATE ledger_accounts SET active = false
        WHERE code = '6640'`);
      const id = await claimOf(w, "10.00");
      await as(w, w.s.hr, "POST", `/v1/expense-claims/${id}/cancel`,
        { note: "duplicate" });
      const r = await run();
      expect(r.exceptions.map((e) => e.code).sort()).toEqual(
        ["ACCOUNT_NOT_OPEN", "CLAIM_NOT_POSTED"]);
      await sql(`UPDATE ledger_accounts SET active = true
        WHERE code = '6640'`);
      expect((await run()).exceptions).toEqual([]);
      expect(await net("2130")).toBe(0n);
    });
  });

  describe("claims repaid through the pay file", () => {
    const FILE = "file-2026-03";
    const paidRun = async () => {
      const id = await claimOf(w, "105.00", "5.00");
      const draft = await postRun(w.ctx, w.s.hr, w.s, "xl-run", MARCH);
      expect(draft.status, draft.text).toBe(201);
      const ok = await as(w, w.o2, "POST",
        `/v1/pay-runs/${draft.body.id}/approve`);
      expect(ok.status, ok.text).toBe(200);
      await run();
      return { id, runId: draft.body.id as string };
    };
    const repay = (runId: string) => tx((t) => repayClaimsViaFile(t, deps(),
      co(), { fileId: FILE, payRunId: runId, date: "2026-03-20",
        by: owner().userId, signedOffBy: w.o2.userId }, at()));
    const match = (amount?: bigint, lineRef = "line-1") => tx((t) =>
      matchClaimsStatementLine(t, deps(), co(), { fileId: FILE, lineRef,
        ...(amount === undefined ? {} : { amount }), date: "2026-03-21",
        by: owner().userId, signedOffBy: w.o2.userId }, at()));

    it("repays 2130 to 1090, then closes the claim on the line",
      async () => {
        const { id, runId } = await paidRun();
        expect(await repay(runId)).toEqual({ count: 1, total: 10500n });
        expect((await run()).exceptions).toEqual([]);
        expect(await net("2130")).toBe(0n);
        expect(BigInt((await sql<{ n: string }>(
          `SELECT COALESCE(sum(credit), 0)::text AS n FROM journal_lines
           WHERE account_code = '1090' AND journal_id IN (SELECT id
             FROM journals WHERE series = 'EP')`))[0]!.n)).toBe(10500n);
        let state = await as(w, owner(), "GET",
          `/v1/ledger/expense-claims?${q()}`);
        expect(state.body.items[0]).toMatchObject({ claimId: id,
          state: "repaid", fileId: FILE, matchedLine: null });
        expect(await match(10500n)).toEqual({ count: 1, total: 10500n });
        expect((await run()).exceptions).toEqual([]);
        // 1090 holds the claim's amount no more: it cleared to 1095.
        expect(await net("2130")).toBe(0n);
        state = await as(w, owner(), "GET",
          `/v1/ledger/expense-claims?${q()}`);
        expect(state.body.items[0]).toMatchObject({ claimId: id,
          state: "closed", matchedLine: "line-1" });
        const [r] = await sql<{ matched_at: string | null }>(
          `SELECT matched_at FROM expense_claim_repayments`);
        expect(r!.matched_at).not.toBeNull();
      });

    it("is idempotent on both steps", async () => {
      const { runId } = await paidRun();
      await repay(runId);
      expect(await repay(runId)).toEqual({ count: 0, total: 0n });
      await match();
      expect(await match(undefined, "line-1")).toEqual(
        { count: 0, total: 0n });
      expect(await match(undefined, "line-2")).toEqual(
        { count: 0, total: 0n });
      const [n] = await sql<{ n: string }>(
        `SELECT count(*)::text AS n FROM posting_events
         WHERE source_type IN ('expense-paid', 'expense-statement-match')`);
      expect(n!.n).toBe("2");
    });

    it("refuses a line that is not the claims' amount", async () => {
      const { runId } = await paidRun();
      await repay(runId);
      await expect(match(10499n)).rejects.toThrow(/statement line/);
      const [r] = await sql<{ matched_at: string | null }>(
        `SELECT matched_at FROM expense_claim_repayments`);
      expect(r!.matched_at).toBeNull();
    });

    it("leaves a claim out that never reached the ledger", async () => {
      await sql(`UPDATE ledger_entities SET active = false`);
      const id = await claimOf(w, "105.00", "5.00");
      await sql(`UPDATE ledger_entities SET active = true`);
      const draft = await postRun(w.ctx, w.s.hr, w.s, "xl-run2", MARCH);
      await as(w, w.o2, "POST", `/v1/pay-runs/${draft.body.id}/approve`);
      expect(await repay(draft.body.id)).toEqual({ count: 0, total: 0n });
      expect(await lines(id)).toEqual([]);
    });
  });

  describe("the chart top-up (migration 2121)", () => {
    const FIFTEEN = ["5330", "6250", "6260", "6520", "6530", "6540", "6550",
      "6610", "6620", "6630", "6640", "6650", "6660", "6670", "6690"];
    const topUp = () => sql(readFileSync(join(MIGRATIONS_DIR,
      "2121_expense_chart_topup.sql"), "utf8").replace(/^--.*$/gm, ""));

    it("adds the missing accounts to a copied chart, once, and keeps " +
      "every other code as it was", async () => {
      await sql(`UPDATE ledger_accounts SET name = 'Renamed by the client'
        WHERE code = '6610'`);
      await sql(`DELETE FROM ledger_accounts WHERE code = ANY ($1)
        AND code <> '6610'`, [FIFTEEN]);
      const before = await sql<{ code: string; name: string }>(
        `SELECT code, name FROM ledger_accounts ORDER BY code`);
      expect(before.length).toBeLessThan(90);
      await topUp();
      const after = await sql<{ code: string; name: string;
        type: string; active: boolean }>(
        `SELECT code, name, type, active FROM ledger_accounts
         ORDER BY code`);
      for (const c of FIFTEEN) {
        expect(after.find((a) => a.code === c), c).toMatchObject(
          { type: "expense", active: true });
      }
      // The client's own name on an account it already had is untouched.
      expect(after.find((a) => a.code === "6610")!.name)
        .toBe("Renamed by the client");
      for (const b of before) {
        expect(after.find((a) => a.code === b.code)!.name).toBe(b.name);
      }
      await topUp();
      const twice = await sql(`SELECT code FROM ledger_accounts`);
      expect(twice.length).toBe(after.length);
    });

    it("only reaches an entity that has copied a chart", async () => {
      await sql(`INSERT INTO ledger_entities (id, company_id, code, name,
        mode, fiscal_year_start_month, created_by, created_at)
        VALUES ('00000000-0000-4000-8000-00000000ee77', $1, 'BARE',
          'No chart yet', 'books', 1, $2, $3)`,
      [co(), owner().userId, at()]);
      await topUp();
      const [n] = await sql<{ n: string }>(
        `SELECT count(*)::text AS n FROM ledger_accounts
         WHERE entity_id = '00000000-0000-4000-8000-00000000ee77'`);
      expect(n!.n).toBe("0");
    });
  });
}
