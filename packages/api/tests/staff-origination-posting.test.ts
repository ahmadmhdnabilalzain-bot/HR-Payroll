import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  ledgerFils,
  originationEvent,
  type PostingGroup,
} from "@payroll/engine";
import { payloadOf, writePostingEvent } from "../src/ledger/outbox";
import { runPosting } from "../src/ledger/posting-run";
import { openControlWorld, stamp, type ControlWorld } from
  "./helpers/control-world";
import { AT, companyKey } from "./helpers/journal-world";
import { COMPANY_A, createTestDb, USER_A } from "./helpers/test-db";

/**
 * The worker posts the origination and the pay run's instalments, and
 * the staff-loan account nets to what is still owed (LEDGER 24bg audit).
 * Golden journals do not move: the new event is a new rule on a new
 * event, and the pay-run journal is the one it always was.
 */
const MAKER = "00000000-0000-4000-8000-0000000000a1";
const CHECKER = "00000000-0000-4000-8000-0000000000a2";
const theKey = companyKey(COMPANY_A);

describe("staff origination posts, and the receivable nets", () => {
  let w: ControlWorld;
  const run = () => w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, theKey,
    stamp(AT), COMPANY_A, w.entityId, USER_A));
  const queue = (event: "pay-run" | "staff-origination", sourceType: string,
    sourceId: string, groups: readonly PostingGroup[], by = MAKER,
    signed = CHECKER) => w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(
    tx, theKey, { companyId: COMPANY_A, entityId: w.entityId, sourceType,
      sourceId, revision: 1, event, entryDate: "2026-03-31",
      payload: payloadOf(groups), preparedBy: by, signedOffBy: signed,
      at: AT, newId: () => randomUUID() }));
  const net = async (account: string) => {
    const [r] = await w.admin.query<{ n: string }>(
      `SELECT (COALESCE(sum(debit), 0) - COALESCE(sum(credit), 0))::text
       AS n FROM journal_lines WHERE account_code = $1`, [account]);
    return BigInt(r!.n);
  };
  const payRun = async (month: number) => {
    const id = randomUUID();
    await w.admin.query(
      `INSERT INTO pay_runs (id, company_id, year, month, status,
         idempotency_key, request_hash, input_hash, snapshot_enc, gross,
         employee_count, created_by, created_at)
       VALUES ($1, $2, 2026, $3, 'approved', $4, $5, $5, 'x', 0, 1, $6,
         $7)`, [id, COMPANY_A, month, `k${month}${id}`, "0".repeat(64),
        MAKER, AT]);
    return id;
  };
  /** A run that took one instalment of 1,000.00 from a loan. */
  const instalment = async (month: number) => queue("pay-run", "pay-run",
    await payRun(month), [{ department: null, headcount: 0, terms: {
      "earnings.basic": 5_000_00n } }, { department: null, headcount: 1,
      terms: { "net.file": 4_000_00n, "deduction.loan": 1_000_00n } }]);

  beforeEach(async () => {
    w = await openControlWorld(async () => {
      const db = await createTestDb();
      return { db, admin: db };
    });
    await w.person("worker", "hr", "service");
  });

  it("a loan debits 1110 and credits cash 1095 (sub-ledger mode)",
    async () => {
      const e = originationEvent("loan", ledgerFils(12_000_00n));
      await queue("staff-origination", "pay-deduction", randomUUID(),
        e.groups, MAKER, MAKER);
      const r = await run();
      expect(r).toMatchObject({ posted: 1, exceptions: [] });
      expect(await net("1110")).toBe(12_000_00n);
      expect(await net("1095")).toBe(-12_000_00n);
      const [j] = await w.admin.query<{ series: string;
        origin: string }>("SELECT series, origin FROM journals");
      expect(j).toMatchObject({ series: "SO", origin: "system" });
    });

  it("a charge debits 1130; the instalments take 1110 down to the " +
    "balance", async () => {
    await queue("staff-origination", "pay-deduction", randomUUID(),
      originationEvent("loan", ledgerFils(12_000_00n)).groups,
      MAKER, MAKER);
    await queue("staff-origination", "pay-deduction", randomUUID(),
      originationEvent("fine", ledgerFils(350_00n)).groups, MAKER, MAKER);
    await instalment(1);
    await instalment(2);
    const r = await run();
    expect(r).toMatchObject({ posted: 4, exceptions: [] });
    // 12,000.00 paid out less two instalments of 1,000.00.
    expect(await net("1110")).toBe(10_000_00n);
    expect(await net("1130")).toBe(350_00n);
    expect(await net("1095")).toBe(-12_350_00n);
  });

  it("an unbalanced origination is refused, never half posted",
    async () => {
      await queue("staff-origination", "pay-deduction", randomUUID(),
        [{ department: null, headcount: 0, terms: {
          "origination.loan": 100n, "origination.cash": 90n } }],
        MAKER, MAKER);
      const r = await run();
      expect(r.posted).toBe(0);
      expect(r.exceptions).toHaveLength(1);
      expect(await net("1110")).toBe(0n);
    });

  it("two people are still required for every other event", async () => {
    await expect(queue("pay-run", "pay-run", randomUUID(),
      [{ department: null, headcount: 0, terms: {
        "earnings.basic": 1n } }], MAKER, MAKER)).rejects.toThrow();
  });
});
