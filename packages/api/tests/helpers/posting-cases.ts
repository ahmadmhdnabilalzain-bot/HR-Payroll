import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { PostingGroup } from "@payroll/engine";
import { anchorHead } from "../../src/ledger/anchor";
import {
  requestLockException,
  signOffLockException,
} from "../../src/ledger/lock-exceptions";
import { prepareDraft } from "../../src/ledger/manual";
import { requestRepost } from "../../src/ledger/repost";
import { closeMonth } from "./close";
import { verifyEntityChain } from "../../src/ledger/integrity";
import {
  payloadOf,
  writePostingEvent,
  type EventPayload,
} from "../../src/ledger/outbox";
import { runPosting } from "../../src/ledger/posting-run";
import {
  declineRule,
  proposeRule,
  signOffRule,
} from "../../src/ledger/rules-store";
import { BUILTIN_RULES, clearingEvent, ledgerFils }
  from "@payroll/engine";
import { openControlWorld, stamp, type ControlWorld, type Person }
  from "./control-world";
import { AT, companyKey } from "./journal-world";
import { COMPANY_A, USER_A, type DbPair } from "./test-db";

const code = (c: string) => expect.objectContaining({ code: c });
const D1 = "00000000-0000-4000-8000-0000000000d1";
const D2 = "00000000-0000-4000-8000-0000000000d2";
const MAKER = "00000000-0000-4000-8000-0000000000a1";
const CHECKER = "00000000-0000-4000-8000-0000000000a2";
const g = (department: string | null, headcount: number,
  terms: PostingGroup["terms"]): PostingGroup =>
  ({ department, headcount, terms });

/** The bank's headline run: gross 938,680.94, net 933,730.94. */
export const HEADLINE: PostingGroup[] = [
  g(D1, 40, { "earnings.basic": 600_000_00n,
    "earnings.housing-transport": 200_000_00n }),
  g(D2, 10, { "earnings.basic": 100_000_00n,
    "earnings.other-allowances": 38_680_94n }),
  g(null, 50, { "net.file": 908_430_94n, "net.held": 25_300_00n,
    "deduction.other": 4_950_00n }),
];

export function postingCases(open: () => Promise<DbPair>): void {
  let w: ControlWorld;
  let svc: Person;
  const theKey = companyKey(COMPANY_A);
  const key = () => theKey;
  const run = (at = AT) => w.as(COMPANY_A, USER_A, (tx) => runPosting(tx,
    key(), stamp(at), COMPANY_A, w.entityId, USER_A));
  const payRun = async (n: number) => {
    const id = randomUUID();
    await w.admin.query(
      `INSERT INTO pay_runs (id, company_id, year, month, status,
         idempotency_key, request_hash, input_hash, snapshot_enc, gross,
         employee_count, created_by, created_at)
       VALUES ($1, $2, 2026, $3, 'approved', $4, $5, $5, 'x', 0, 1, $6,
         $7)`, [id, COMPANY_A, n, `k${n}${id}`, "0".repeat(64), MAKER, AT]);
    return id;
  };
  const queue = (sourceId: string, revision: number,
    payload: EventPayload = payloadOf(HEADLINE, { employees: [
      { ref: "emp-ref-0001", terms: { "net.file": "100" } }] }),
    event: "pay-run" | "final-settlement" = "pay-run") =>
    w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, key(), {
      companyId: COMPANY_A, entityId: w.entityId, sourceType: event,
      sourceId, revision, event, entryDate: "2026-03-31", payload,
      preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
      newId: () => randomUUID() }));
  const sum = async (account: string, side: "debit" | "credit") =>
    (await w.admin.query<{ n: string }>(
      `SELECT COALESCE(sum(${side}), 0)::text AS n FROM journal_lines
       WHERE account_code = $1`, [account]))[0]!.n;

  beforeEach(async () => {
    w = await openControlWorld(open);
    svc = await w.person("worker", "hr", "service");
    for (const [d, n] of [[D1, "Ops"], [D2, "Sales"]]) {
      await w.admin.query(
        `INSERT INTO departments (id, company_id, name, created_at)
         VALUES ($1, $2, $3, $4)`, [d, COMPANY_A, n, AT]);
    }
  });

  describe("the pay stream", () => {
    it("posts the headline run from the outbox, as the worker", async () => {
      const id = await payRun(3);
      await queue(id, 1);
      const r = await run();
      expect(r).toMatchObject({ posted: 1, exceptions: [] });
      const [j] = await w.admin.query<{ created_by: string;
        total_debit: bigint; rule_id: string; rule_version: number;
        prepared_by: string; signed_off_by: string; origin: string }>(
        "SELECT * FROM journals");
      expect(j).toMatchObject({ created_by: svc.id, origin: "system",
        total_debit: 93868094n, rule_id: "pay-run", rule_version: 1,
        prepared_by: MAKER, signed_off_by: CHECKER });
      expect(await sum("2110", "credit")).toBe("90843094");
      expect(await sum("2115", "credit")).toBe("2530000");
      expect(await sum("2150", "credit")).toBe("495000");
      expect(BigInt(await sum("5010", "debit")) +
        BigInt(await sum("5020", "debit")) +
        BigInt(await sum("5030", "debit"))).toBe(93868094n);
      const lines = await w.admin.query<{ employee_ref: string | null }>(
        "SELECT employee_ref FROM journal_lines");
      expect(lines.every((l) => l.employee_ref === null)).toBe(true);
      const [sealed] = await w.admin.query<{ n: string }>(
        "SELECT count(*)::text AS n FROM journal_detail");
      expect(sealed!.n).toBe("1");
      const [pp] = await w.admin.query<{ n: string }>(
        "SELECT count(*)::text AS n FROM payroll_postings");
      expect(pp!.n).toBe("1");
    });

    it("clears the paid file to 1090, then the statement to 1095",
      async () => {
        await queue(await payRun(3), 1);
        const file = randomUUID();
        const step = (event: "salary-file-release" | "statement-match",
          fileId: string, amount: bigint) => w.as(COMPANY_A, USER_A,
          (tx) => writePostingEvent(tx, key(), {
            companyId: COMPANY_A, entityId: w.entityId, sourceType: event,
            sourceId: fileId, revision: 1, event, entryDate: "2026-03-31",
            payload: payloadOf(clearingEvent(event, ledgerFils(amount))
              .groups), preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
            newId: () => randomUUID() }));
        await step("salary-file-release", file, 908_430_94n);
        await step("statement-match", file, 908_430_94n);
        expect(await run()).toMatchObject({ posted: 3, exceptions: [] });
        // The file only: the 25,300.00 held stays owed in 2115.
        expect(BigInt(await sum("2110", "credit"))
          - BigInt(await sum("2110", "debit"))).toBe(0n);
        expect(await sum("2115", "credit")).toBe("2530000");
        expect(await sum("1090", "credit")).toBe("90843094");
        expect(await sum("1090", "debit")).toBe("90843094");
        expect(await sum("1095", "credit")).toBe("90843094");
        const js = await w.admin.query<{ series: string;
          total_debit: bigint }>(
          "SELECT series, total_debit FROM journals ORDER BY chain_seq");
        expect(js.map((j) => j.series)).toEqual(["PR", "PF", "BM"]);
        expect(js.slice(1).every((j) => j.total_debit === 90843094n))
          .toBe(true);
      });

    it("a clearing step is refused unbalanced, never half posted",
      async () => {
        const bad = payloadOf([{ department: null, headcount: 0, terms: {
          "release.owed": 100n, "release.cleared": 90n } }]);
        await w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, key(), {
          companyId: COMPANY_A, entityId: w.entityId,
          sourceType: "salary-file-release", sourceId: randomUUID(),
          revision: 1, event: "salary-file-release",
          entryDate: "2026-03-31", payload: bad, preparedBy: MAKER,
          signedOffBy: CHECKER, at: AT, newId: () => randomUUID() }));
        const r = await run();
        expect(r.posted).toBe(0);
        expect(r.exceptions).toHaveLength(1);
        const [n] = await w.admin.query<{ n: string }>(
          "SELECT count(*)::text AS n FROM journals");
        expect(n!.n).toBe("0");
      });

    it("builds one balanced GL batch with the journal", async () => {
      await queue(await payRun(3), 1);
      await run();
      const [b] = await w.admin.query<{ line_count: number;
        total_debit: bigint; unmapped_count: number }>(
        "SELECT * FROM gl_batches");
      expect(b).toMatchObject({ line_count: 7, total_debit: 93868094n,
        unmapped_count: 7 });
    });

    it("posts once however often the command runs", async () => {
      await queue(await payRun(3), 1);
      await run();
      expect(await run()).toMatchObject({ posted: 0 });
      const [n] = await w.admin.query<{ n: string }>(
        "SELECT count(*)::text AS n FROM journals");
      expect(n!.n).toBe("1");
    });

    it("two runs at once post it once", async () => {
      await queue(await payRun(3), 1);
      const rs = await Promise.all([run(), run()]);
      expect(rs.map((r) => r.posted).sort()).toEqual([0, 1]);
      const [n] = await w.admin.query<{ n: string }>(
        "SELECT count(*)::text AS n FROM journals");
      expect(n!.n).toBe("1");
    });

    it("a rerun reverses the earlier revision and posts its own",
      async () => {
        const id = await payRun(3);
        await queue(id, 1);
        await run();
        await queue(id, 2);
        expect(await run()).toMatchObject({ posted: 1, reposted: 1 });
        const js = await w.admin.query<{ reverses_id: string | null }>(
          "SELECT reverses_id FROM journals ORDER BY chain_seq");
        expect(js.map((j) => j.reverses_id === null))
          .toEqual([true, false, true]);
        expect(BigInt(await sum("2110", "credit"))
          - BigInt(await sum("2110", "debit"))).toBe(90843094n);
        const v = await w.as(COMPANY_A, USER_A, (tx) =>
          verifyEntityChain(tx, COMPANY_A, w.entityId));
        expect(v).toMatchObject({ ok: true, checked: 3 });
      });

    it("what cannot post waits as an exception, then posts", async () => {
      await queue(await payRun(3), 1);
      await w.admin.query(
        `UPDATE ledger_accounts SET active = false
         WHERE code = '5020'`);
      const r = await run();
      expect(r.posted).toBe(0);
      expect(r.exceptions).toEqual([expect.objectContaining({
        code: "ACCOUNT_NOT_OPEN", detail: "5020" })]);
      expect(await run()).toMatchObject({ posted: 0 });
      const open = await w.admin.query(
        "SELECT 1 FROM posting_exceptions WHERE status = 'open'");
      expect(open).toHaveLength(1);
      await w.admin.query(
        "UPDATE ledger_accounts SET active = true WHERE code = '5020'");
      expect(await run()).toMatchObject({ posted: 1 });
      expect(await w.admin.query(
        "SELECT 1 FROM posting_exceptions WHERE status = 'open'"))
        .toHaveLength(0);
    });

    it("an unbalanced event is an exception, never a journal", async () => {
      await queue(await payRun(3), 1, payloadOf([g(null, 5,
        { "earnings.basic": 100n, "net.file": 90n })]));
      const r = await run();
      expect(r.exceptions[0]).toMatchObject({ code: "RULE_UNBALANCED" });
      expect(r.exceptions[0]!.detail).not.toMatch(/\d{2,}/);
      const [row] = await w.admin.query<{ detail: string }>(
        "SELECT detail FROM posting_exceptions");
      expect(row!.detail).not.toMatch(/\d{2,}/);
      expect(await w.admin.query("SELECT 1 FROM journals")).toHaveLength(0);
    });

    it("a settlement posts to the control accounts only", async () => {
      await queue(await payRun(3), 1, payloadOf([g(null, 1, {
        "settlement.gratuity": 12_000_00n, "settlement.leave": 3_000_00n,
        "settlement.net": 15_000_00n })]), "final-settlement");
      expect(await run()).toMatchObject({ posted: 1 });
      expect(await sum("5210", "debit")).toBe("1200000");
      expect(await sum("2110", "credit")).toBe("1500000");
    });

    it("the outbox row lives and dies with its transaction", async () => {
      const id = await payRun(3);
      await expect(w.as(COMPANY_A, USER_A, async (tx) => {
        await writePostingEvent(tx, key(), {
          companyId: COMPANY_A, entityId: w.entityId,
          sourceType: "pay-run", sourceId: id, revision: 1,
          event: "pay-run", entryDate: "2026-03-31",
          payload: payloadOf(HEADLINE), preparedBy: MAKER,
          signedOffBy: CHECKER, at: AT, newId: () => randomUUID() });
        throw new Error("approval failed");
      })).rejects.toThrow("approval failed");
      expect(await w.admin.query("SELECT 1 FROM posting_events"))
        .toHaveLength(0);
      const first = await queue(id, 1);
      const again = await queue(id, 1);
      expect(again).toEqual({ id: first.id, inserted: false });
    });
  });

  describe("who may post (open points 4 and 6)", () => {
    it("only the pinned worker is the posting worker", async () => {
      const other = await w.person("other", "hr", "service").catch(
        (e: unknown) => e);
      expect(String(other)).toMatch(/duplicate key/);
      const human = await w.person("human");
      await expect(human.as(async (_t, p) => p.isService))
        .resolves.toBe(false);
      await expect(svc.as(async (_t, p) => p.isService))
        .resolves.toBe(true);
    });

    it("an API key user cannot be pinned", async () => {
      const id = "00000000-0000-4000-8000-0000000000e1";
      await w.admin.query(
        `INSERT INTO users (id, email, display_name, password_hash, kind,
           created_at) VALUES ($1, 'k@service.invalid', 'k', NULL,
           'service', $2)`, [id, AT]);
      await w.admin.query(
        `INSERT INTO memberships (company_id, user_id, role, created_at)
         VALUES ($1, $2, 'hr', $3)`, [COMPANY_A, id, AT]);
      await w.admin.query(
        `INSERT INTO api_keys (id, company_id, key_id, name,
           service_user_id, scopes, rate_limit_per_minute, status,
           secret_hash, created_by, created_at)
         VALUES ($1, $2, '0123456789abcdef', 'k', $1, '{}', 60, 'active',
           'h', $3, $4)`, [id, COMPANY_A, USER_A, AT]);
      await w.admin.query("ALTER TABLE finance_posting_workers "
        + "DISABLE TRIGGER finance_posting_workers_fixed");
      await w.admin.query("DELETE FROM finance_posting_workers");
      await expect(w.admin.query(
        `INSERT INTO finance_posting_workers (company_id, user_id, set_by,
           set_at) VALUES ($1, $2, $3, $4)`, [COMPANY_A, id, USER_A, AT]))
        .rejects.toThrow(/API key user/);
    });

  });

  describe("rules: two people, versioned", () => {
    let a: Person;
    let b: Person;
    const line = BUILTIN_RULES[0]!.lines;
    beforeEach(async () => {
      a = await w.person("rule-a");
      b = await w.person("rule-b");
      await w.give(a, "manage-rules");
      await w.give(b, "manage-rules");
    });
    const propose = (who: Person, effectiveFrom = "2026-04-01") =>
      who.as((tx, p, s) => proposeRule(tx, p, s, { ruleId: "pay-run",
        event: "pay-run", series: "PY", effectiveFrom, lines: line }));

    it("a second person, stepped up, activates; the new version is used"
      + " from its date", async () => {
      await queue(await payRun(3), 1);
      await run();
      const v = await propose(a);
      expect(v).toBe(2);
      await expect(a.as((tx, p, s) => signOffRule(tx, p, s, "pay-run", v),
        { mfa: true })).rejects.toThrow(/prepared this|signed|SOD/i);
      await expect(b.as((tx, p, s) => signOffRule(tx, p, s, "pay-run", v),
        { mfa: false })).rejects.toThrow(code("MFA_REQUIRED"));
      await b.as((tx, p, s) => signOffRule(tx, p, s, "pay-run", v),
        { mfa: true });
      const april = await payRun(4);
      await w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, key(), {
        companyId: COMPANY_A, entityId: w.entityId, sourceType: "pay-run",
        sourceId: april, revision: 1, event: "pay-run",
        entryDate: "2026-04-30", payload: payloadOf(HEADLINE),
        preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
        newId: () => randomUUID() }));
      await run();
      const js = await w.admin.query<{ rule_version: number;
        series: string }>(
        "SELECT rule_version, series FROM journals ORDER BY chain_seq");
      expect(js).toEqual([{ rule_version: 1, series: "PR" },
        { rule_version: 2, series: "PY" }]);
    });

    it("a rule that sends pay to a normal account fails its dry run",
      async () => {
        await expect(a.as((tx, p, s) => proposeRule(tx, p, s, {
          ruleId: "pay-run", event: "pay-run", series: "PR",
          effectiveFrom: "2026-04-01", lines: line.map((l) =>
            l.account === "2115" ? { ...l, account: "2010" } : l) })))
          .rejects.toThrow(code("RULE_DRY_RUN_FAILED"));
      });

    it("needs the grant; a declined version never counts", async () => {
      const nobody = await w.person("nobody");
      await expect(propose(nobody)).rejects.toThrow(code("GRANT_REQUIRED"));
      const v = await propose(a);
      await b.as((tx, p, s) => declineRule(tx, p, s, "pay-run", v));
      await expect(b.as((tx, p, s) => signOffRule(tx, p, s, "pay-run", v),
        { mfa: true })).rejects.toThrow(code("RULE_NOT_WAITING"));
    });
  });

  describe("the daily head anchor", () => {
    it("anchors once a day and the integrity check reads it back",
      async () => {
        await queue(await payRun(3), 1);
        await run();
        const reader = await w.person("auditor");
        await w.give(reader, "audit-read");
        const one = await reader.as((tx, p, s) => anchorHead(tx, p, s));
        const two = await reader.as((tx, p, s) => anchorHead(tx, p, s));
        expect(one).toMatchObject({ anchored: true, chainSeq: 1 });
        expect(two).toMatchObject({ anchored: false, chainSeq: 1 });
        const check = () => w.as(COMPANY_A, USER_A, (tx) =>
          verifyEntityChain(tx, COMPANY_A, w.entityId));
        expect(await check()).toMatchObject({ ok: true });
        await w.admin.query(
          `INSERT INTO ledger_anchors (company_id, entity_id, anchor_date,
             chain_seq, head_hash, audit_seq, audit_hash, created_by,
             created_at) SELECT company_id, entity_id, '2026-03-11', 1, $1,
             audit_seq, audit_hash, created_by, created_at
           FROM ledger_anchors`, ["f".repeat(64)]);
        expect(await check()).toMatchObject({ ok: false, firstBadSeq: 1 });
      });

    it("needs the audit-read grant or an owner", async () => {
      const nobody = await w.person("nobody");
      await expect(nobody.as((tx, p, s) => anchorHead(tx, p, s)))
        .rejects.toThrow(code("GRANT_REQUIRED"));
    });
  });

  describe("the database guards (open points 4 and 6)", () => {
    let n = 100;
    /** A balanced raw journal in an open month, as the app role. */
    const raw = (o: { by: string; origin: string; prepared?: string;
      signed?: string }) => w.owner.as(async (tx) => {
      n += 1;
      const id = `00000000-0000-4000-8000-0000000f${String(n).padStart(4,
        "0")}`;
      await tx.query(
        `INSERT INTO journals (id, company_id, entity_id, series, number,
           entry_date, posting_date, period_year, period_month, origin,
           source_type, source_id, created_by, prepared_by, signed_off_by,
           line_count, total_debit, tx_id, chain_seq, prev_hash, hash,
           created_at)
         VALUES ($1, $2, $3, 'RZ', $4, '2026-05-10', '2026-05-10', 2026, 5,
           $5, 'raw', 'raw-1', $6, $7, $8, 2, 5, 0, $4, $9, $9, $10)`,
        [id, COMPANY_A, w.entityId, n, o.origin, o.by, o.prepared ?? null,
          o.signed ?? null, "7".repeat(64), AT]);
      await tx.query(
        `INSERT INTO journal_lines (company_id, journal_id, entity_id,
           line_no, account_code, debit, credit, account_class,
           source_type, source_id) VALUES
           ($1, $2, $3, 1, '6120', 5, 0, 'normal', 'raw', 'r'),
           ($1, $2, $3, 2, '2010', 0, 5, 'normal', 'raw', 'r')`,
        [COMPANY_A, id, w.entityId]);
    });

    it("only the pinned worker makes a system journal", async () => {
      await raw({ by: svc.id, origin: "system" });
      await expect(raw({ by: USER_A, origin: "system" })).rejects.toThrow(
        /made by the posting worker/);
    });

    it("a system journal that names people must match its event",
      async () => {
        await expect(raw({ by: svc.id, origin: "system", prepared: MAKER,
          signed: CHECKER })).rejects.toThrow(/people of its event/);
      });

    it("a manual journal needs its prepare, sign-off and post",
      async () => {
        await expect(raw({ by: USER_A, origin: "manual", prepared: MAKER,
          signed: CHECKER })).rejects.toThrow(
          /prepare, sign-off and post/);
      });

    it("a row starts in its first state, even for the app role",
      async () => {
        const approved = w.owner.as((tx) => tx.query(
          `INSERT INTO period_close_requests (id, company_id, entity_id,
             period_year, period_month, target, status, requested_by,
             requested_at, decided_by, decided_at, step_up_checked)
           VALUES (gen_random_uuid(), $1, $2, 2026, 6, 'soft-closed',
             'approved', $3, $4, $5, $4, true)`,
          [COMPANY_A, w.entityId, USER_A, AT, MAKER]));
        await expect(approved).rejects.toThrow(/starts as requested/);
        const draft = w.owner.as((tx) => tx.query(
          `INSERT INTO journal_drafts (id, company_id, entity_id, entry,
             entry_hash, total_debit, status, prepared_by, prepared_at,
             decided_by, decided_at)
           VALUES (gen_random_uuid(), $1, $2, '{}', $3, 1, 'signed-off',
             $4, $5, $6, $5)`,
          [COMPANY_A, w.entityId, "a".repeat(64), USER_A, AT, MAKER]));
        await expect(draft).rejects.toThrow(/starts as prepared/);
        const rule = (id: string, version: number, builtin: boolean,
          status: string) => w.owner.as((tx) => tx.query(
          `INSERT INTO posting_rule_versions (company_id, entity_id,
             rule_id, version, event, definition, definition_hash,
             effective_from, builtin, status, proposed_by, proposed_at,
             step_up_checked)
           VALUES ($1, $2, $3, $4, 'pay-run', '{}', $5, '2000-01-01', $6,
             $7, $8, $9, $6)`, [COMPANY_A, w.entityId, id, version,
            "a".repeat(64), builtin, status, USER_A, AT]));
        await expect(rule("mine", 1, false, "active")).rejects.toThrow(
          /starts as proposed/);
        await expect(rule("pay-run", 2, true, "active")).rejects.toThrow(
          /only version 1/);
        await expect(rule("mine", 1, true, "active")).rejects.toThrow(
          /only version 1/);
      });
  });

  describe("close, reopen, close again", () => {
    it("the second close spends its own request", async () => {
      const a = await w.person("fin-a");
      const b = await w.person("fin-b");
      await w.give(a, "close-period", "post");
      await w.give(b, "close-period");
      await closeMonth(a, b, "2026-03", "soft-closed");
      const id = await a.as((tx, p, s) => requestLockException(tx, p, s,
        { kind: "reopen", period: "2026-03", subjectRef: "2026-03",
          reason: "late", expiresAt: "2026-06-01T00:00:00.000Z" }));
      await b.as((tx, p, s) => signOffLockException(tx, p, s, id),
        { mfa: true });
      await closeMonth(a, b, "2026-03", "soft-closed");
      await closeMonth(a, b, "2026-03", "closed");
      const [r] = await w.admin.query<{ status: string }>(
        "SELECT status FROM ledger_periods WHERE month = 3");
      expect(r!.status).toBe("closed");
    });
  });

  describe("reversing pay, and the repost command", () => {
    it("a reversal of a pay journal needs view-pay-cost", async () => {
      await queue(await payRun(3), 1);
      await run();
      const [j] = await w.admin.query<{ id: string }>(
        "SELECT id FROM journals");
      const clerk = await w.person("clerk");
      await w.give(clerk, "prepare");
      const content = { kind: "reversal" as const, entityId: w.entityId,
        journalId: j!.id };
      await expect(clerk.as((tx, p, s) => prepareDraft(tx, p, s,
        content))).rejects.toThrow(code("GRANT_REQUIRED"));
      await w.give(clerk, "view-pay-cost");
      await expect(clerk.as((tx, p, s) => prepareDraft(tx, p, s,
        content))).resolves.toBeDefined();
    });

    it("repost reverses and posts again; it needs post and a step-up",
      async () => {
        const id = await payRun(3);
        await queue(id, 1);
        await run();
        const poster = await w.person("poster");
        await w.give(poster, "post");
        const again = (mfa: boolean) => poster.as((tx, p, s) =>
          requestRepost(tx, key(), p, s, "pay-run", id), { mfa });
        await expect(again(false)).rejects.toThrow(code("MFA_REQUIRED"));
        expect(await again(true)).toMatchObject({ revision: 2 });
        expect(await run()).toMatchObject({ posted: 1, reposted: 1 });
        const nobody = await w.person("nobody");
        await expect(nobody.as((tx, p, s) => requestRepost(tx, key(), p,
          s, "pay-run", id), { mfa: true })).rejects.toThrow(
          code("GRANT_REQUIRED"));
      });
  });
}

