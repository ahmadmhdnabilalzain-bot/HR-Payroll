import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it }
  from "vitest";
import {
  clearingEvent,
  ledgerFils,
  otherPayAccrual,
  otherPayRelease,
  type OtherPayFacts,
  type PostingEventInput,
  type PostingEventType,
} from "@payroll/engine";
import { payloadOf, writePostingEvent } from "../src/ledger/outbox";
import { runPosting } from "../src/ledger/posting-run";
import { openControlWorld, stamp, type ControlWorld, type Person }
  from "./helpers/control-world";
import { AT, companyKey } from "./helpers/journal-world";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { COMPANY_A, USER_A } from "./helpers/test-db";

const MAKER = "00000000-0000-4000-8000-0000000000a1";
const CHECKER = "00000000-0000-4000-8000-0000000000a2";

/**
 * Other payments' journals through the posting worker on real
 * PostgreSQL: the accrual, the release and the statement match post
 * balanced entries in their own series, a returned line is cleared from
 * salaries payable and never expensed twice, and the pay run's own
 * accounts are never touched by a payment that is not a payroll.
 */
describe.skipIf(!ADMIN_URL)("other payment journals on real PostgreSQL",
  () => {
    afterAll(closeAll);
    afterEach(closeAll);
    let w: ControlWorld;
    let svc: Person;
    const theKey = companyKey(COMPANY_A);
    const key = () => theKey;
    const queue = (source: string, input: PostingEventInput | null,
      sourceType = input?.event ?? "x") => input === null ? undefined
      : w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, key(), {
        companyId: COMPANY_A, entityId: w.entityId, sourceType,
        sourceId: source, revision: 1, event: input.event as
          PostingEventType, entryDate: "2026-03-31",
        payload: payloadOf(input.groups), preparedBy: MAKER,
        signedOffBy: CHECKER, at: AT, newId: () => randomUUID() }));
    const run = () => w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, key(),
      stamp(AT), COMPANY_A, w.entityId, USER_A));
    const net = async (account: string) => BigInt((await w.admin.query<
      { n: string }>(`SELECT COALESCE(sum(debit - credit), 0)::text AS n
      FROM journal_lines WHERE account_code = $1`, [account]))[0]!.n);
    const series = async () => (await w.admin.query<{ series: string }>(
      "SELECT series FROM journals ORDER BY chain_seq")).map((j) =>
      j.series);

    beforeEach(async () => {
      w = await openControlWorld(() => freshPgPair(4));
      svc = await w.person("worker", "hr", "service");
      expect(svc.id).toBeTruthy();
    });

    it("a bonus: accrued, released, then matched to the statement",
      async () => {
        const f: OtherPayFacts = { type: "bonus", returnedLine: false };
        const id = randomUUID();
        await queue(id, otherPayAccrual(f, 250_000n));
        await queue(id, otherPayRelease(f, 250_000n),
          "other-payment-release");
        await queue(id, clearingEvent("statement-match",
          ledgerFils(250_000n)), "statement-match");
        expect(await run()).toMatchObject({ posted: 3, exceptions: [] });
        expect(await series()).toEqual(["OP", "OP", "BM"]);
        expect(await net("5090")).toBe(250_000n);
        // Owed in accrued expenses, then released: nothing left owed.
        expect(await net("2020")).toBe(0n);
        // Released to 1090, then cleared to the settlement control.
        expect(await net("1090")).toBe(0n);
        expect(await net("1095")).toBe(-250_000n);
        // Never salaries payable: this was not a payroll.
        expect(await net("2110")).toBe(0n);
      });

    it("a reimbursement is owed in 2130", async () => {
      const f: OtherPayFacts = { type: "reimbursement",
        returnedLine: false };
      const id = randomUUID();
      await queue(id, otherPayAccrual(f, 4_000n));
      expect(await run()).toMatchObject({ posted: 1 });
      expect(await net("2130")).toBe(-4_000n);
      await queue(id, otherPayRelease(f, 4_000n), "other-payment-release");
      await run();
      expect(await net("2130")).toBe(0n);
    });

    it("a returned line clears 2110 and is expensed once, by the run",
      async () => {
        // The pay run booked the pay: Dr 5010 / Cr 2110 for the line.
        const f: OtherPayFacts = { type: "rectification",
          returnedLine: true };
        const runId = randomUUID();
        await w.admin.query(
          `INSERT INTO pay_runs (id, company_id, year, month, status,
             idempotency_key, request_hash, input_hash, snapshot_enc,
             gross, employee_count, created_by, created_at)
           VALUES ($1, $2, 2026, 3, 'approved', $3, $4, $4, 'x', 0, 1, $5,
             $6)`, [runId, COMPANY_A, `k${runId}`, "0".repeat(64), MAKER,
            AT]);
        await queue(runId, { event: "pay-run", groups: [
          { department: null, headcount: 1, terms: {
            "earnings.basic": 9_900n } },
          { department: null, headcount: 1, terms: {
            "net.file": 9_900n } }] }, "pay-run");
        await run();
        expect(await net("2110")).toBe(-9_900n);
        const id = randomUUID();
        expect(otherPayAccrual(f, 9_900n)).toBeNull();
        await queue(id, otherPayRelease(f, 9_900n),
          "other-payment-release");
        expect(await run()).toMatchObject({ posted: 1, exceptions: [] });
        // Salaries payable ends at zero; the expense is the run's alone.
        expect(await net("2110")).toBe(0n);
        expect(await net("5010")).toBe(9_900n);
        expect(await net("5090")).toBe(0n);
        expect(await net("1090")).toBe(-9_900n);
      });
  });
